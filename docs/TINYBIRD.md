# Tinybird Integration Guide

Real-time analytics platform for sub-100ms user-facing dashboards. This guide establishes integration patterns for our Next.js application.

---

## Core Principles

### Code-First Always
- All Tinybird resources defined in `tinybird/` directory (datasources, pipes)
- Changes deployed via `tb --cloud deploy`
- No manual UI configuration
- Git is source of truth

### CLI Forward (Not Classic)
- We use Tinybird Forward branch, not Classic
- Commands: `tb --cloud [command]`
- Staging → Production deployment workflow (`tb deployment promote`)
- No Docker required for cloud deployments

### Schema Immutability
- ClickHouse doesn't allow column type changes on AggregatingMergeTree
- Breaking schema changes require:
  1. Delete old resource (remove file, deploy)
  2. Deploy new resource with correct schema
  3. OR delete workspace and recreate (cleanest for major migrations)

---

## Authentication & Deployment

### First-Time Setup
```bash
# Install CLI
pip install tinybird-cli

# Authenticate to workspace
cd tinybird
tb login --host https://api.eu-west-1.aws.tinybird.co
# Opens browser for OAuth
```

### Deploy Workflow
```bash
# Deploy resources (creates staging deployment)
npm run tb:push

# Promote staging to production
cd tinybird && tb --cloud deployment promote --wait

# Verify deployment
tb --cloud datasource ls
tb --cloud pipe ls
```

### NPM Scripts
- `npm run tb:push` - Deploy with `--allow-destructive-operations` flag
- `npm run tb:push:force` - Deploy with `--yes` (CI/CD)

### CI/CD (GitHub Actions)
```yaml
# .github/workflows/tinybird.yml
- name: Deploy Tinybird
  run: cd tinybird && tb --cloud deploy --yes
  env:
    TB_HOST: https://api.eu-west-1.aws.tinybird.co
    TB_TOKEN: ${{ secrets.TINYBIRD_ADMIN_TOKEN }}
```

---

## Architecture

### Hybrid Supabase + Tinybird

```
User Actions (votes, reviews)
         ↓
    ┌────┴────┐
    ↓         ↓
Supabase    Tinybird Events API
(state)     (analytics)
    ↓         ↓
Streaks     Materialized Views → API Endpoints → Dashboard
Settings
```

**Why Hybrid:**
- **Supabase**: Transactional data (ACID, RLS, relationships)
- **Tinybird**: Analytical queries (speed, scale, time-series)

### Dual-Write Pattern

```typescript
// In server action
export const voteYes = authAction.action(async ({ parsedInput, ctx }) => {
  // 1. Write to Supabase (source of truth)
  await supabase.from('votes').insert({
    candidate_id: parsedInput.candidateId,
    resolution: 'YES',
    reviewer_id: ctx.userId,
    workspace_id: ctx.workspaceId,
  })

  // 2. Send to Tinybird (analytics) - fire and forget
  await sendTinybirdEvent('vote_events', {
    timestamp: new Date().toISOString(),
    workspace_id: ctx.workspaceId,
    user_id: ctx.userId,
    field_type: parsedInput.fieldType,
    resolution: 'YES',
  })
})
```

---

## Schema Design & Migration

### Data Source Definition

```sql
# tinybird/datasources/vote_events.datasource

DESCRIPTION >
    Raw vote events from review sessions

SCHEMA >
    `timestamp` DateTime DEFAULT now(),
    `workspace_id` String,
    `user_id` String,
    `candidate_id` String,
    `field_type` LowCardinality(String),
    `resolution` LowCardinality(String)

ENGINE MergeTree
ENGINE_PARTITION_KEY toYYYYMM(timestamp)
ENGINE_SORTING_KEY timestamp, workspace_id, user_id
ENGINE_TTL timestamp + INTERVAL 365 DAY
```

### Column Type Selection

```
High cardinality (user_id, candidate_id)  → String
Low cardinality (field_type, resolution)  → LowCardinality(String)
Timestamps                                → DateTime
Counts, durations                         → UInt32 or UInt64
Booleans                                  → UInt8
```

### Materialized Views with AggregateFunction

**CRITICAL:** Materialized views using `*State` functions require `AggregateFunction` types in destination datasource.

**Pipe Definition (Source):**
```sql
# tinybird/pipes/mv_workspace_daily_metrics.pipe

NODE aggregate
SQL >
    SELECT
        toDate(timestamp) as date,
        workspace_id,
        field_type,
        countIfState(resolution = 'YES') as yes_count,      -- Produces AggregateFunction
        countIfState(resolution = 'NO') as no_count,        -- Produces AggregateFunction
        countState() as total_votes,                        -- Produces AggregateFunction
        uniqExactState(user_id) as unique_reviewers         -- Produces AggregateFunction
    FROM vote_events
    GROUP BY date, workspace_id, field_type

TYPE materialized
DATASOURCE workspace_daily_metrics
```

**Datasource Definition (Destination):**
```sql
# tinybird/datasources/workspace_daily_metrics.datasource

DESCRIPTION >
    Pre-aggregated daily metrics per workspace

SCHEMA >
    `date` Date,
    `workspace_id` String,
    `field_type` LowCardinality(String),
    `yes_count` AggregateFunction(countIf, UInt8),          -- MUST match *State output
    `no_count` AggregateFunction(countIf, UInt8),           -- MUST match *State output
    `total_votes` AggregateFunction(count),                 -- MUST match *State output
    `unique_reviewers` AggregateFunction(uniqExact, String) -- MUST match *State output

ENGINE AggregatingMergeTree
ENGINE_SORTING_KEY date, workspace_id, field_type
```

**Querying Materialized Data:**
```sql
-- Use *Merge functions to read aggregated values
SELECT
    date,
    workspace_id,
    field_type,
    countIfMerge(yes_count) as yes_votes,
    countIfMerge(no_count) as no_votes,
    countMerge(total_votes) as total,
    uniqExactMerge(unique_reviewers) as unique_users
FROM workspace_daily_metrics
WHERE workspace_id = {{String(workspace_id, required=True)}}
GROUP BY date, workspace_id, field_type
ORDER BY date DESC
```

### Schema Migration Strategy

**Breaking Change Example:** Changing `yes_count` from `UInt64` → `AggregateFunction(countIf, UInt8)`

ClickHouse AggregatingMergeTree **does not allow column type changes**. You must recreate:

**Option 1: Step-by-Step Deletion (Preferred)**
```bash
# 1. Delete materialized view
rm tinybird/pipes/mv_workspace_daily_metrics.pipe
npm run tb:push

# 2. Delete datasource
rm tinybird/datasources/workspace_daily_metrics.datasource
npm run tb:push

# 3. Create with correct schema
# (recreate both files with correct types)
npm run tb:push
```

**Option 2: Workspace Recreation (Fastest for Major Migrations)**
```bash
# 1. Delete workspace in Tinybird UI
# 2. Create new workspace
# 3. Re-authenticate
tb login --host https://api.eu-west-1.aws.tinybird.co

# 4. Deploy all resources fresh
npm run tb:push
cd tinybird && tb --cloud deployment promote --wait
```

---

## Pipes and Endpoints

### Endpoint Pipe Structure

```sql
# tinybird/pipes/quality_trend.pipe

DESCRIPTION >
    Daily acceptance rate trend for workspace dashboard

NODE daily_aggregation
SQL >
    SELECT
        toDate(timestamp) as date,
        workspace_id,
        countIf(resolution = 'YES') as accepted,
        countIf(resolution = 'NO') as rejected,
        count() as total,
        round(accepted / total * 100, 1) as acceptance_rate
    FROM vote_events
    WHERE workspace_id = {{String(workspace_id, required=True)}}
      AND timestamp >= {{DateTime(start_date, '2024-01-01')}}
      AND timestamp <= {{DateTime(end_date, now())}}
    GROUP BY date, workspace_id
    ORDER BY date DESC

NODE endpoint
SQL >
    SELECT * FROM daily_aggregation
    LIMIT {{Int32(limit, 30)}}

TYPE endpoint
```

### Multi-Tenant Security

**CRITICAL:** Always filter by `workspace_id` in every pipe:

```sql
-- CORRECT: Workspace isolation enforced
WHERE workspace_id = {{String(workspace_id, required=True)}}

-- WRONG: Data leak across workspaces
WHERE user_id = {{String(user_id)}}
```

---

## Next.js Integration

### Environment Variables

```bash
# .env.local

# Server-side only (never expose to client)
TINYBIRD_ADMIN_TOKEN=p.eyJ...

# Public (safe for client)
NEXT_PUBLIC_TINYBIRD_HOST=https://api.tinybird.co
```

### API Route Pattern

```typescript
// src/app/api/analytics/[endpoint]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'

const ALLOWED_ENDPOINTS = [
  'quality_trend',
  'field_breakdown',
  'user_engagement',
] as const

export async function GET(
  request: NextRequest,
  { params }: { params: { endpoint: string } }
) {
  // 1. Authenticate
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  // 2. Validate endpoint (allowlist)
  if (!ALLOWED_ENDPOINTS.includes(params.endpoint as any)) {
    return NextResponse.json({ error: 'Invalid endpoint' }, { status: 400 })
  }

  // 3. Inject workspace_id from authenticated session
  const searchParams = new URLSearchParams(request.nextUrl.searchParams)
  searchParams.set('workspace_id', workspaceId!)

  // 4. Forward to Tinybird
  const tinybirdUrl = `${process.env.NEXT_PUBLIC_TINYBIRD_HOST}/v0/pipes/${params.endpoint}.json?${searchParams}`

  const response = await fetch(tinybirdUrl, {
    headers: {
      Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
    },
  })

  if (!response.ok) {
    console.error(`Tinybird error:`, await response.text())
    return NextResponse.json({ error: 'Query failed' }, { status: 500 })
  }

  return NextResponse.json(await response.json())
}
```

### SWR Hook Pattern

```typescript
// src/hooks/use-quality-trend.ts
'use client'

import useSWR from 'swr'

interface QualityTrendPoint {
  date: string
  acceptance_rate: number
  total: number
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
}

export function useQualityTrend(options: { startDate?: string; endDate?: string } = {}) {
  const params = new URLSearchParams()
  if (options.startDate) params.set('start_date', options.startDate)
  if (options.endDate) params.set('end_date', options.endDate)

  const { data, error, isLoading, mutate } = useSWR<{ data: QualityTrendPoint[] }>(
    `/api/analytics/quality_trend?${params}`,
    fetcher,
    {
      refreshInterval: 60000,      // Refresh every minute
      dedupingInterval: 30000,     // Dedupe requests within 30s
      revalidateOnFocus: false,
    }
  )

  return {
    trend: data?.data ?? [],
    isLoading,
    isError: !!error,
    refresh: mutate,
  }
}
```

---

## Event Ingestion

### Server-Side Event Helper

```typescript
// src/lib/tinybird/events.ts
const TINYBIRD_EVENTS_URL = `${process.env.NEXT_PUBLIC_TINYBIRD_HOST}/v0/events`

interface TinybirdEvent {
  timestamp?: string
  [key: string]: unknown
}

export async function sendTinybirdEvent(
  datasource: string,
  event: TinybirdEvent
): Promise<void> {
  const eventWithTimestamp = {
    timestamp: new Date().toISOString(),
    ...event,
  }

  try {
    const response = await fetch(
      `${TINYBIRD_EVENTS_URL}?name=${datasource}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventWithTimestamp),
      }
    )

    if (!response.ok) {
      console.error(`Tinybird ingest failed: ${await response.text()}`)
    }
  } catch (error) {
    // Log but don't throw - analytics shouldn't break user flows
    console.error('Tinybird event send failed:', error)
  }
}
```

### Event Design Rules

1. **Immutable** - Never update, only append
2. **Denormalized** - Include all context at write time (workspace_id, user_id, etc.)
3. **Server timestamps** - Don't trust client timestamps
4. **Fire-and-forget** - Don't block user actions on analytics

---

## Project Structure

```
tinybird/
├── datasources/
│   ├── vote_events.datasource              # Raw events
│   ├── ai_usage_events.datasource          # AI metrics
│   └── workspace_daily_metrics.datasource  # Materialized view target
├── pipes/
│   ├── analytics_summary.pipe              # Summary stats endpoint
│   ├── quality_trend.pipe                  # Trend chart endpoint
│   ├── field_breakdown.pipe                # Field comparison endpoint
│   ├── user_engagement.pipe                # User activity endpoint
│   └── mv_workspace_daily_metrics.pipe     # Materialized view definition
├── .tinyb                                   # Auth config (gitignored)
└── .tinyenv                                 # Host config (committed)
```

---

## Security Checklist

### Token Management
- [ ] Admin token in environment variables only
- [ ] Never expose admin token to client
- [ ] Rotate tokens periodically

### Data Isolation
- [ ] Every pipe filters by `workspace_id`
- [ ] API route injects `workspace_id` from session
- [ ] Allowlist pattern for endpoint validation

### Rate Limiting
- [ ] SWR deduplication (30s interval)
- [ ] Client-side request debouncing
- [ ] Monitor for 429 responses

---

## Critical Patterns

### When to Use Materialized Views

| Scenario | Use MV? |
|----------|---------|
| Query over 7+ days of data | Yes |
| Same aggregation in multiple endpoints | Yes |
| Response time > 200ms on raw data | Yes |
| Query runs < 10x per day | No |
| Need latest data (< 1 min old) | No |

### Supabase vs Tinybird Decision

| Use Case | Platform | Why |
|----------|----------|-----|
| Dashboard trends | Tinybird | Fast time-series aggregations |
| Leaderboards | Tinybird | Real-time ranking |
| User streaks | Supabase | Atomic updates, ACID |
| Settings | Supabase | CRUD, RLS |

---

## References

- [Tinybird Docs](https://www.tinybird.co/docs/forward)
- [Events API](https://www.tinybird.co/docs/forward/get-data-in/events-api)
- [Materialized Views](https://www.tinybird.co/docs/forward/work-with-data/optimize/materialized-views)
- [ClickHouse AggregateFunction](https://clickhouse.com/docs/en/sql-reference/data-types/aggregatefunction)

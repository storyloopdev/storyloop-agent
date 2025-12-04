# Tinybird Integration Guide

**Intent:**
Tinybird is our real-time analytics platform, providing sub-100ms query responses for user-facing dashboards. This guide establishes patterns for integrating Tinybird with our Next.js application.

Treat these rules as policy.

---

## 0. Initial Setup

### Prerequisites

- Python 3.8+ (for Tinybird CLI)
- Tinybird account at [tinybird.co](https://www.tinybird.co)

### One-Time Setup

1. **Install Tinybird CLI**
   ```bash
   pip install tinybird-cli
   ```

2. **Authenticate with your workspace**
   ```bash
   cd tinybird
   tb auth
   # Follow prompts to enter your admin token
   ```

3. **Deploy resources to Tinybird**
   ```bash
   npm run tb:push
   ```

4. **Configure environment variables**

   Add to `.env.local`:
   ```bash
   NEXT_PUBLIC_TINYBIRD_HOST=https://api.tinybird.co
   TINYBIRD_ADMIN_TOKEN=p.eyJ...  # From Tinybird Settings > Tokens
   ```

### NPM Scripts

| Command | Description |
|---------|-------------|
| `npm run tb:check` | Validate resources without deploying |
| `npm run tb:push` | Deploy resources to Tinybird (interactive) |
| `npm run tb:push:force` | Deploy resources without confirmation |

### CI/CD

Tinybird resources are automatically deployed via GitHub Actions:
- **On PR**: Validates syntax (`tb deploy --check`)
- **On merge to main**: Deploys to production (`tb deploy --yes`)

Required GitHub Secrets:
- `TINYBIRD_HOST`: API host (e.g., `https://api.tinybird.co`)
- `TINYBIRD_ADMIN_TOKEN`: Workspace admin token

### Getting Your Token

1. Go to [Tinybird](https://app.tinybird.co) → Your Workspace
2. Navigate to **Tokens** in the left sidebar
3. Copy the **Admin token** (or create a scoped token with required permissions)

---

## 1. Architecture Overview

### What Tinybird Is

Tinybird is managed ClickHouse with developer tooling:
- **Data Sources**: Tables that store event data (columnar, compressed)
- **Pipes**: SQL queries that transform data, publishable as API endpoints
- **Materialized Views**: Pre-computed aggregations updated at ingest time
- **Events API**: HTTP endpoint for streaming event ingestion

### Our Hybrid Architecture

```
User Actions (votes, reviews)
         ↓
    ┌────┴────┐
    ↓         ↓
Supabase    Tinybird Events API
(state)     (analytics)
    ↓         ↓
Streaks     Data Sources
Achievements   ↓
Settings    Materialized Views
               ↓
            Pipes (SQL)
               ↓
            API Endpoints
               ↓
         /api/analytics/[endpoint]
               ↓
            Dashboard UI
```

**Why Hybrid:**
- **Supabase** for transactional data (streaks, achievements, settings) - needs ACID, constraints, RLS
- **Tinybird** for analytical queries (trends, aggregations, leaderboards) - needs speed, scale, real-time

---

## 2. Data Flow Principles

### Dual-Write Pattern

When a vote is cast, write to both systems:

```typescript
// In vote server action
export const voteYes = authAction
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // 1. Write to Supabase (source of truth)
    await supabase.from('votes').insert({
      candidate_id: payload.candidateId,
      resolution: 'YES',
      reviewer_id: ctx.userId,
      workspace_id: ctx.workspaceId,
    })

    // 2. Send to Tinybird (analytics)
    await sendTinybirdEvent('vote_events', {
      timestamp: new Date().toISOString(),
      workspace_id: ctx.workspaceId,
      user_id: ctx.userId,
      candidate_id: payload.candidateId,
      field_type: payload.fieldType,
      resolution: 'YES',
    })

    // 3. Update streak in Supabase (transactional)
    await updateUserStreak(ctx.userId, ctx.workspaceId)
  })
```

### Event Design Rules

1. **Immutable events** - Never update, only append
2. **Include all context** - Denormalize at write time (workspace_id, field_type, etc.)
3. **Use server timestamps** - Don't trust client timestamps
4. **Fire-and-forget** - Don't block user actions on analytics writes

---

## 3. Data Sources

### Schema Design

Define schemas in `.datasource` files:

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
    `resolution` LowCardinality(String),
    `session_id` Nullable(String)

ENGINE MergeTree
ENGINE_PARTITION_KEY toYYYYMM(timestamp)
ENGINE_SORTING_KEY timestamp, workspace_id, user_id
ENGINE_TTL timestamp + INTERVAL 365 DAY
```

### Schema Best Practices

| Rule | Rationale |
|------|-----------|
| Use `LowCardinality(String)` for enums | 10x compression, faster queries |
| Partition by month | Balance between too many/few partitions |
| Sort by query patterns | timestamp, workspace_id first for our queries |
| Set TTL for retention | Control storage costs, comply with policies |
| Use `Nullable()` sparingly | Adds overhead, prefer defaults |

### Column Type Selection

```
High cardinality (user_id, candidate_id)  → String
Low cardinality (field_type, resolution)  → LowCardinality(String)
Timestamps                                → DateTime (not DateTime64 unless needed)
Counts, durations                         → UInt32 or UInt64
Booleans                                  → UInt8 (0/1)
Optional fields                           → Nullable(T) or default value
```

---

## 4. Pipes and Endpoints

### Pipe Structure

Pipes are SQL queries organized in `.pipe` files:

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

### Parameter Patterns

```sql
-- Required parameter (no default)
{{String(workspace_id, required=True)}}

-- Optional with default
{{DateTime(start_date, '2024-01-01')}}
{{Int32(limit, 100)}}

-- Array parameter for IN clauses
{{Array(field_types, 'String', "['TITLE', 'DESCRIPTION']")}}
```

### Multi-Tenant Security

**Critical:** Always filter by `workspace_id` in every pipe:

```sql
-- CORRECT: Workspace isolation enforced
WHERE workspace_id = {{String(workspace_id, required=True)}}

-- WRONG: Data leak across workspaces
WHERE user_id = {{String(user_id)}}
```

---

## 5. Materialized Views

### When to Use

Use materialized views when:
- Query aggregates large time ranges
- Same aggregation used by multiple endpoints
- Response time > 200ms on raw data

### Example: Daily Metrics

```sql
# tinybird/pipes/mv_workspace_daily_metrics.pipe

DESCRIPTION >
    Pre-aggregated daily metrics per workspace

NODE aggregate
SQL >
    SELECT
        toDate(timestamp) as date,
        workspace_id,
        field_type,
        countIf(resolution = 'YES') as yes_count,
        countIf(resolution = 'NO') as no_count,
        count() as total_votes,
        uniqExact(user_id) as unique_reviewers
    FROM vote_events
    GROUP BY date, workspace_id, field_type

TYPE materialized
DATASOURCE workspace_daily_metrics
ENGINE AggregatingMergeTree
ENGINE_SORTING_KEY date, workspace_id, field_type
```

### Materialized View Constraints

**Avoid in materialized views:**
- `ORDER BY` (ordering happens at query time)
- `DISTINCT` (use `uniqExact()` instead)
- Window functions (`ROW_NUMBER`, `LAG`, etc.)
- Nested `GROUP BY` clauses

**Prefer:**
- Simple aggregations: `count()`, `sum()`, `avg()`, `min()`, `max()`
- Unique counts: `uniqExact()`, `uniq()`
- Conditional: `countIf()`, `sumIf()`

---

## 6. Next.js Integration

### Environment Variables

```bash
# .env.local

# Server-side only (never expose to client)
TINYBIRD_ADMIN_TOKEN=p.eyJ...      # For signing JWTs
TINYBIRD_WORKSPACE=abc123...       # Workspace UUID

# Public (safe for client)
NEXT_PUBLIC_TINYBIRD_HOST=https://api.tinybird.co
```

### API Route Pattern

Create a dynamic proxy route that:
1. Validates the endpoint name (allowlist)
2. Injects workspace_id from session
3. Forwards to Tinybird with server-side token

```typescript
// src/app/api/analytics/[endpoint]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'

const ALLOWED_ENDPOINTS = [
  'quality_trend',
  'field_breakdown',
  'user_engagement',
  'leaderboard',
] as const

type AllowedEndpoint = typeof ALLOWED_ENDPOINTS[number]

export async function GET(
  request: NextRequest,
  { params }: { params: { endpoint: string } }
) {
  // 1. Authenticate
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    return NextResponse.json(
      { error: 'No workspace selected' },
      { status: 400 }
    )
  }

  // 2. Validate endpoint (allowlist)
  const endpoint = params.endpoint as AllowedEndpoint
  if (!ALLOWED_ENDPOINTS.includes(endpoint)) {
    return NextResponse.json(
      { error: 'Invalid endpoint' },
      { status: 400 }
    )
  }

  // 3. Build Tinybird URL
  const searchParams = new URLSearchParams(request.nextUrl.searchParams)
  searchParams.set('workspace_id', workspaceId) // Inject workspace

  const tinybirdUrl = new URL(
    `/v0/pipes/${endpoint}.json`,
    process.env.NEXT_PUBLIC_TINYBIRD_HOST
  )
  tinybirdUrl.search = searchParams.toString()

  // 4. Forward request
  const response = await fetch(tinybirdUrl.toString(), {
    headers: {
      Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
    },
  })

  if (!response.ok) {
    const error = await response.text()
    console.error(`Tinybird error for ${endpoint}:`, error)
    return NextResponse.json(
      { error: 'Analytics query failed' },
      { status: response.status }
    )
  }

  const data = await response.json()
  return NextResponse.json(data)
}
```

### SWR Hook Pattern

```typescript
// src/lib/api/analytics/use-quality-trend.ts
'use client'

import useSWR from 'swr'

interface QualityTrendPoint {
  date: string
  acceptance_rate: number
  total: number
}

interface UseQualityTrendOptions {
  startDate?: string
  endDate?: string
  refreshInterval?: number
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch analytics')
  return res.json()
}

export function useQualityTrend(options: UseQualityTrendOptions = {}) {
  const { startDate, endDate, refreshInterval = 60000 } = options

  const params = new URLSearchParams()
  if (startDate) params.set('start_date', startDate)
  if (endDate) params.set('end_date', endDate)

  const url = `/api/analytics/quality_trend?${params.toString()}`

  const { data, error, isLoading, mutate } = useSWR<{
    data: QualityTrendPoint[]
  }>(url, fetcher, {
    refreshInterval,
    revalidateOnFocus: false,
    dedupingInterval: 30000,
  })

  return {
    trend: data?.data ?? [],
    isLoading,
    isError: !!error,
    refresh: mutate,
  }
}
```

### Server Component Pattern

For dashboards that don't need real-time updates:

```typescript
// src/app/(app)/analytics/page.tsx
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { QualityTrendChart } from './_components/quality-trend-chart'

async function fetchTinybirdData(endpoint: string, params: Record<string, string>) {
  const searchParams = new URLSearchParams(params)
  const url = `${process.env.NEXT_PUBLIC_TINYBIRD_HOST}/v0/pipes/${endpoint}.json?${searchParams}`

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
    },
    next: { revalidate: 60 }, // Cache for 60 seconds
  })

  if (!response.ok) throw new Error('Failed to fetch analytics')
  return response.json()
}

export default async function AnalyticsPage() {
  const session = await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  const trendData = await fetchTinybirdData('quality_trend', {
    workspace_id: workspaceId!,
    limit: '30',
  })

  return (
    <div>
      <h1>Quality Analytics</h1>
      <QualityTrendChart data={trendData.data} />
    </div>
  )
}
```

---

## 7. Event Ingestion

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
  // Add timestamp if not provided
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

export async function sendTinybirdEvents(
  datasource: string,
  events: TinybirdEvent[]
): Promise<void> {
  // NDJSON format for batch ingestion
  const ndjson = events
    .map(e => JSON.stringify({ timestamp: new Date().toISOString(), ...e }))
    .join('\n')

  try {
    await fetch(`${TINYBIRD_EVENTS_URL}?name=${datasource}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
        'Content-Type': 'application/x-ndjson',
      },
      body: ndjson,
    })
  } catch (error) {
    console.error('Tinybird batch send failed:', error)
  }
}
```

### Event Rate Limits

| Limit | Free | Developer | Enterprise |
|-------|------|-----------|------------|
| Requests/sec | 100 | 100 | Higher |
| Payload size | 10 MB | 100 MB | 100 MB |
| Daily queries | 1,000 | Unlimited | Unlimited |

---

## 8. Project Structure

### Tinybird Directory Layout

```
tinybird/
├── datasources/
│   ├── vote_events.datasource       # Raw vote events
│   ├── session_events.datasource    # Review session starts/ends
│   └── workspace_daily_metrics.datasource  # Materialized view target
├── pipes/
│   ├── quality_trend.pipe           # Endpoint: acceptance rate over time
│   ├── field_breakdown.pipe         # Endpoint: quality by field type
│   ├── user_engagement.pipe         # Endpoint: user activity metrics
│   ├── leaderboard.pipe             # Endpoint: top reviewers
│   └── mv_workspace_daily_metrics.pipe  # Materialized view definition
├── tokens.yaml                       # Token definitions
└── .tinyenv                         # Environment config
```

### Deployment

```bash
# Install CLI
pip install tinybird-cli

# Authenticate
tb auth

# Deploy all resources
tb push

# Deploy with data source changes (destructive)
tb push --force

# Check status
tb datasource ls
tb pipe ls
```

---

## 9. Testing and Development

### Local Development

```bash
# Start Tinybird local (requires Docker)
tb local start

# Push to local instance
tb push --local

# Query local endpoint
curl "http://localhost:8000/v0/pipes/quality_trend.json?workspace_id=test&token=local"
```

### Testing Pipes

```bash
# Test pipe with parameters
tb sql "SELECT * FROM quality_trend WHERE workspace_id = 'test-workspace'" --limit 10

# Check query plan
tb sql "EXPLAIN SELECT ..."
```

### Monitoring

```bash
# View recent queries
tb query log

# Check data source stats
tb datasource stats vote_events
```

---

## 10. Security Checklist

### Token Management

- [ ] Admin token stored in environment variables only
- [ ] Never expose admin token to client-side code
- [ ] Use scoped tokens for specific datasources/pipes if needed
- [ ] Rotate tokens periodically

### Data Isolation

- [ ] Every pipe filters by `workspace_id`
- [ ] API route injects `workspace_id` from authenticated session
- [ ] No pipe allows querying across workspaces
- [ ] Allowlist pattern for endpoint validation

### Rate Limiting

- [ ] Implement client-side request debouncing
- [ ] Use SWR deduplication (default 2s, we use 30s)
- [ ] Cache responses where appropriate
- [ ] Monitor for 429 responses

---

## 11. Decision Framework

### When to Query Tinybird

| Use Case | Where | Why |
|----------|-------|-----|
| Dashboard metrics | Tinybird | Fast aggregations over time |
| Leaderboards | Tinybird | Real-time ranking queries |
| Trend charts | Tinybird | Time-series optimized |
| Quality breakdown | Tinybird | Group by aggregations |

### When to Query Supabase

| Use Case | Where | Why |
|----------|-------|-----|
| User streaks | Supabase | Needs atomic updates |
| Achievements | Supabase | Transactional integrity |
| Settings | Supabase | CRUD operations |
| Current candidate | Supabase | RLS, relationships |

### When to Use Materialized Views

| Scenario | Use MV? |
|----------|---------|
| Query over 7+ days of data | Yes |
| Same aggregation in multiple endpoints | Yes |
| Response time > 200ms | Yes |
| Query runs < 10x per day | No |
| Need latest data (< 1 min old) | No |

---

## 12. References

### Official Documentation
- [Tinybird Docs](https://www.tinybird.co/docs)
- [Events API](https://www.tinybird.co/docs/forward/get-data-in/events-api)
- [Pipes Reference](https://www.tinybird.co/docs/forward/work-with-data/pipes)
- [Next.js JWT Guide](https://www.tinybird.co/docs/forward/work-with-data/publish-data/guides/consume-apis-nextjs)

### GitHub Examples
- [tinybirdco/next-tinybird](https://github.com/tinybirdco/next-tinybird) - Official Next.js package
- [tinybirdco/guide-nextjs-jwt-auth](https://github.com/tinybirdco/guide-nextjs-jwt-auth) - JWT authentication
- [tinybirdco/web-analytics-starter-kit](https://github.com/tinybirdco/web-analytics-starter-kit) - Full analytics kit

### Community Resources
- [Real-Time Dashboard with Tremor](https://dev.to/mfts/building-a-real-time-analytics-dashboard-with-nextjs-tinybird-and-tremor-a-comprehensive-guide-15k0)
- [Tinybird + Vercel Edge](https://upstash.com/blog/kafka-tinybird-vercel-edge)

---

## Changelog

| Date | Change |
|------|--------|
| 2024-12-03 | Initial guide created |

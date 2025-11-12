# Background Worker

Autonomous job processor for AI-powered suggestion generation and Azure DevOps synchronization.

## Quick Start

```bash
# Local development
npm run worker:dev

# Production
npm run build:worker
npm run start:worker

# Docker
docker-compose up worker
```

## Requirements

- Node.js 20+
- PostgreSQL (via Supabase)
- Azure OpenAI API access

## Environment Variables

```bash
# Required
DATABASE_URL="postgresql://user:pass@host:5432/db"
ENCRYPTION_KEY="your-32-char-key"

# Worker Configuration
WORKER_ID="worker-1"                          # Auto-generated if not set
WORKER_TYPES="CLARITY_SUGGESTION,ADO_SYNC"   # Comma-separated job types
POLL_INTERVAL_MS="5000"                       # Check for jobs every 5s
MAX_CONCURRENT_JOBS="3"                       # Process 3 jobs in parallel
LOCK_TIMEOUT_MS="300000"                      # 5min timeout for stale jobs

# Rate Limiting (Azure OpenAI)
OPENAI_MAX_TOKENS_PER_MINUTE="90000"
OPENAI_MAX_REQUESTS_PER_MINUTE="60"
OPENAI_MAX_COST_PER_HOUR="5.0"
OPENAI_TOKEN_COST_PER_1K="0.06"

# Health Check
HEALTH_PORT="3001"                            # HTTP health endpoint
```

## Architecture

```
┌─────────────┐
│   Web App   │  Enqueues job (user votes "NO")
└──────┬──────┘
       │
       ▼
┌─────────────┐
│  PostgreSQL │  background_jobs table
└──────┬──────┘
       │  Polls every 5s
       ▼
┌─────────────┐
│   Worker    │  Claims → Processes → Completes
└─────────────┘
```

### Components

- **PollingEngine** - Main loop, polls database for PENDING jobs
- **JobClaimer** - Atomic claiming with `FOR UPDATE SKIP LOCKED`
- **JobExecutor** - Runs job handlers, manages retries
- **LifecycleManager** - Registration, graceful shutdown
- **HeartbeatManager** - Health checks, config polling
- **HealthCheckServer** - HTTP endpoint at `:3001/health`

### Job Types

| Type | Handler | Purpose |
|------|---------|---------|
| `CLARITY_SUGGESTION` | `processSuggestionJob` | Generate AI suggestions for unclear work items |
| `ADO_SYNC` | `processAdoSyncJob` | Sync work items from Azure DevOps |
| `CONSENSUS_EVALUATION` | `processConsensusEvaluation` | Award points when suggestions reach approval threshold |

## Job Lifecycle

1. Web app enqueues job: `status=PENDING`
2. Worker claims job: `status=RUNNING, locked_by=worker-id`
3. Handler processes job
4. Worker marks complete: `status=COMPLETED` or `status=FAILED`

### Retry Logic

```
Attempt 1: Failed → retry in 1s
Attempt 2: Failed → retry in 2s
Attempt 3: Failed → retry in 4s
Attempt 4: Failed → PERMANENTLY FAILED
```

## Deployment

### Docker Compose

```yaml
services:
  worker:
    build: .
    command: npm run start:worker
    environment:
      DATABASE_URL: ${DATABASE_URL}
      WORKER_ID: worker-prod-1
      WORKER_TYPES: CLARITY_SUGGESTION,ADO_SYNC
    restart: unless-stopped
```

### Horizontal Scaling

Run multiple workers with unique `WORKER_ID` values. PostgreSQL row locking prevents race conditions.

```bash
# Terminal 1
WORKER_ID=worker-1 npm run start:worker

# Terminal 2
WORKER_ID=worker-2 npm run start:worker
```

## Monitoring

### Health Check

```bash
curl http://localhost:3001/health
```

Response:
```json
{
  "status": "healthy",
  "workerId": "worker-1",
  "agentType": "CLARITY_SUGGESTION",
  "enabled": true,
  "activeJobs": 2,
  "concurrency": 3
}
```

### Database Queries

```sql
-- Pending jobs
SELECT id, type, attempts, run_at
FROM background_jobs
WHERE status = 'PENDING'
ORDER BY run_at;

-- Failed jobs
SELECT id, type, last_error, updated_at
FROM background_jobs
WHERE status = 'FAILED'
ORDER BY updated_at DESC;

-- Job stats
SELECT status, COUNT(*)
FROM background_jobs
GROUP BY status;
```

### Docker Logs

```bash
docker-compose logs -f worker
```

## Troubleshooting

### Worker won't start

```bash
# Check database connection
psql $DATABASE_URL -c "SELECT 1;"

# Verify schema
# Migrations in supabase/migrations/

# Check dependencies
npm install
```

### Jobs stuck in RUNNING

Stale jobs are auto-recovered on next poll cycle (released if `locked_at` > 5min old).

Manual fix:
```sql
UPDATE background_jobs
SET status = 'PENDING', locked_at = NULL, locked_by = NULL
WHERE status = 'RUNNING' AND locked_at < NOW() - INTERVAL '5 minutes';
```

### Rate limiting

If logs show frequent "Rate limited" messages:

1. Increase `OPENAI_MAX_TOKENS_PER_MINUTE` (if you have higher quota)
2. Decrease `MAX_CONCURRENT_JOBS` (fewer parallel jobs)
3. Increase `POLL_INTERVAL_MS` (poll less frequently)

### High costs

```bash
# Monitor costs
docker-compose logs worker | grep "hourlyCost"

# Reduce costs
# 1. Lower OPENAI_MAX_COST_PER_HOUR
# 2. Use cheaper model (update OPENAI_TOKEN_COST_PER_1K)
# 3. Reduce MAX_CONCURRENT_JOBS
```

## Development

### Run Tests

```bash
npm test -- src/worker/
```

### Debug

```bash
npm run worker:dev -- --inspect
# Attach debugger in VS Code
```

### Simulate Jobs

```typescript
import { enqueueJob } from '@/lib/db/queries/background-jobs'

await enqueueJob({
  type: 'CLARITY_SUGGESTION',
  payload: { candidateId: 'your-id' }
})
```

## Database Schema

The `background_jobs` table must exist with:

- `locked_at` - When job was claimed
- `locked_by` - Worker ID that claimed it
- `unique_key` - Idempotency

Schema is in `supabase/migrations/`.

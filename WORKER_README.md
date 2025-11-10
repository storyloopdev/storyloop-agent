# Background Worker Setup Guide

This guide explains how to run the background job worker for AI-powered suggestion generation.

## 🆕 New Architecture (Recommended)

As of the recent redesign, the worker system has been completely refactored to follow SOLID principles with a clean, plugin-based architecture.

### Using the New Worker

```bash
# Start with new architecture (recommended)
USE_NEW_WORKER=true npm run start:worker

# Or in Docker
docker-compose up worker  # Set USE_NEW_WORKER=true in docker-compose.yml
```

### Key Improvements

- **Plugin Architecture**: Each job type is a self-contained plugin
- **Dependency Injection**: All components receive dependencies, no global state
- **SOLID Principles**: Single Responsibility, Open/Closed, Dependency Inversion
- **100% Testable**: Every component can be unit tested in isolation
- **Extensible**: Add new job types without modifying core code

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                       Worker System                          │
│                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   Polling    │───▶│  Job Claimer │───▶│ Job Executor │  │
│  │   Engine     │    │              │    │              │  │
│  └──────────────┘    └──────────────┘    └──────────────┘  │
│         │                                         │          │
│         │             ┌──────────────┐           │          │
│         └────────────▶│  Heartbeat   │           │          │
│                       │   Manager    │           │          │
│                       └──────────────┘           │          │
│                                                  │          │
│                       ┌──────────────┐           │          │
│                       │   Lifecycle  │           │          │
│                       │   Manager    │           │          │
│                       └──────────────┘           │          │
│                                                  │          │
│                       ┌──────────────────────────┘          │
│                       │                                     │
│                       ▼                                     │
│              ┌─────────────────┐                            │
│              │ Plugin Registry │                            │
│              ├─────────────────┤                            │
│              │ • Clarity Plugin│──────▶ processSuggestionJob│
│              │ • ADO Sync Plugin│──────▶ processAdoSyncJob │
│              └─────────────────┘                            │
└─────────────────────────────────────────────────────────────┘
```

### Components

- **Worker**: Main orchestrator coordinating all components
- **PollingEngine**: Manages the main worker loop
- **JobClaimer**: Atomic job claiming with `FOR UPDATE SKIP LOCKED`
- **JobExecutor**: Executes jobs via plugins
- **PluginRegistry**: Manages job handler plugins
- **HeartbeatManager**: Sends periodic health updates
- **LifecycleManager**: Handles registration/shutdown
- **HealthCheckServer**: HTTP endpoint for monitoring

### Adding New Job Types

1. Create plugin implementing `JobPlugin` interface
2. Register in `WorkerContainer`
3. No changes to core worker code needed

Example:
```typescript
export class MyJobPlugin implements JobPlugin {
  readonly type = BackgroundJobType.MY_JOB
  readonly name = 'my-job'
  readonly version = '1.0.0'

  async execute(payload, context) {
    // Your job logic
  }

  getConfig() {
    return {
      maxConcurrency: 5,
      timeoutMs: 60000,
      retryStrategy: new ExponentialBackoffRetry(),
    }
  }
}
```

## Legacy Architecture (OLD)

> **Note**: The old worker implementation (`job-worker.ts`) is still available but deprecated.
> It will be removed in a future release. Please migrate to the new architecture.

To use the legacy worker:
```bash
npm run start:worker  # Without USE_NEW_WORKER flag
```

## Architecture (OLD)

```
┌─────────────────┐
│   Web App       │ ← User votes "NO"
│  (Next.js)      │
└────────┬────────┘
         │ Enqueues job in DB
         ▼
┌─────────────────┐
│   PostgreSQL    │
│ BackgroundJob   │
└────────┬────────┘
         │ Polls every 5s
         ▼
┌─────────────────┐
│  Worker Process │
│  (job-worker.ts)│
│                 │
│  • Claims jobs  │
│  • Rate limits  │
│  • Calls OpenAI │
│  • Creates      │
│    suggestions  │
└─────────────────┘
```

## Job Processing Architecture

ADNO uses **two different job processors** for different use cases:

### Production Worker (`src/worker/job-worker.ts`)

**Use for:** Automated background processing in production

- **Execution:** Runs as standalone process (`npm run start:worker` or via Docker)
- **Strategy:** Continuous polling with atomic job claiming
- **Concurrency:** Configurable parallel processing (default 3 jobs)
- **Features:**
  - Automatic retry with exponential backoff
  - Stale job recovery for crashed workers
  - Rate limiting with token bucket algorithm
  - Graceful shutdown handling

### Admin Processor (`src/shared/jobs/manual-runner.ts`)

**Use for:** Manual testing, debugging, and admin-triggered processing

- **Execution:** HTTP endpoint at `/api/admin/jobs` (POST request)
- **Strategy:** Synchronous, on-demand processing
- **Concurrency:** Processes up to 5 jobs per request
- **Features:**
  - Manual job triggering via admin UI
  - Testing without running full worker
  - Debugging individual job failures

### When to Use Which?

| Scenario | Use |
|----------|-----|
| Production deployment | **Production Worker** (job-worker.ts) |
| Local development | **Production Worker** (recommended) |
| Testing single job | **Admin Processor** (via API endpoint) |
| Debugging job failures | **Admin Processor** (synchronous errors) |
| CI/CD pipeline | **Production Worker** (Docker) |

Both processors share the same suggestion-building logic from `src/shared/jobs/suggestion.service.ts`.

## Features

### ✅ Production-Ready
- **Atomic job claiming** with `FOR UPDATE SKIP LOCKED` (prevents race conditions)
- **Exponential backoff retry** (1s → 2s → 4s, max 3 attempts)
- **Stale job recovery** (releases locks from crashed workers)
- **Graceful shutdown** on SIGTERM/SIGINT
- **Concurrency limiting** (configurable, default 3 concurrent jobs)

### 💰 Cost Control
- **Token rate limiting** (default 90k tokens/minute)
- **Request rate limiting** (default 60 requests/minute)
- **Hourly cost cap** (default $5/hour safety limit)
- **Token estimation** before API calls
- **Real-time cost tracking**

### 🔍 Observability
- **Structured logging** with worker ID
- **Job status tracking** (PENDING → RUNNING → COMPLETED/FAILED)
- **Retry attempt counting**
- **Processing duration metrics**

## Quick Start

### 1. Run Database Migration

The worker requires additional fields on the `BackgroundJob` table:

```bash
npm run prisma:migrate
```

This adds:
- `lockedAt` - Timestamp when job was claimed
- `lockedBy` - Worker ID that claimed the job
- `uniqueKey` - For idempotency checks

### 2. Install Dependencies

```bash
npm install
```

New dependencies:
- `p-limit` - Concurrency control
- `tsx` - TypeScript execution

### 3. Configure Environment

Copy `.env.example` to `.env.local` and configure:

```bash
# Required
DATABASE_URL="postgresql://adno:development@localhost:5432/adno_dev"
ENCRYPTION_KEY="your-encryption-key"

# Optional - Worker tuning
WORKER_ID="worker-local-1"
POLL_INTERVAL_MS="5000"
MAX_CONCURRENT_JOBS="3"

# Optional - Cost control
OPENAI_MAX_TOKENS_PER_MINUTE="90000"
OPENAI_MAX_REQUESTS_PER_MINUTE="60"
OPENAI_MAX_COST_PER_HOUR="5.0"
OPENAI_TOKEN_COST_PER_1K="0.06"
```

### 4. Start the Worker

#### Option A: Local Development

```bash
# Terminal 1: Start database
docker-compose up postgres

# Terminal 2: Start web app
npm run dev

# Terminal 3: Start worker
npm run start:worker
```

#### Option B: Docker (Recommended for Production)

```bash
# Start everything (database + worker)
docker-compose up

# Or just the worker (if web app runs elsewhere)
docker-compose up postgres worker
```

#### Option C: Multiple Workers (Horizontal Scaling)

```bash
# Worker 1
WORKER_ID=worker-1 npm run start:worker

# Worker 2
WORKER_ID=worker-2 npm run start:worker

# Worker 3
WORKER_ID=worker-3 npm run start:worker
```

Each worker will claim jobs independently. PostgreSQL row locking prevents conflicts.

## How It Works

### Job Lifecycle

1. **User votes "NO"** on a work item with low clarity score
2. **Web app enqueues job**:
   ```typescript
   await backgroundJobRepository.enqueueJob({
     type: 'CLARITY_SUGGESTION',
     payload: { candidateId: '123', triggeredBy: 'user-456' }
   })
   ```

3. **Worker polls database** every 5 seconds
4. **Worker claims job** atomically (sets `status=RUNNING`, `lockedBy=worker-id`)
5. **Worker processes job**:
   - Fetches candidate from database
   - Checks rate limits
   - Calls Azure OpenAI API
   - Generates improved text
   - Creates new `Candidate` with `isSuggestion=true`
6. **Worker marks job complete** (sets `status=COMPLETED`)

### Failure Handling

```
Attempt 1: Failed → Retry in 1s
Attempt 2: Failed → Retry in 2s
Attempt 3: Failed → Retry in 4s
Attempt 4: Failed → PERMANENTLY FAILED
```

Failed jobs remain in database for inspection (check `lastError` field).

### Rate Limiting

The worker uses a **token bucket algorithm** to prevent:
- Exceeding Azure OpenAI quota
- Runaway costs from bugs/loops

**Example logs:**
```
[worker-1] Rate limiter: 85234/90000 tokens, $1.2450/$5.0000/hr
[worker-1] Rate limited, waiting 1234ms...
```

If limits are hit, the worker **waits** before proceeding (job stays in RUNNING state).

## Monitoring

### Check Job Status

```sql
-- Pending jobs
SELECT id, type, attempts, "runAt", "createdAt"
FROM "BackgroundJob"
WHERE status = 'PENDING'
ORDER BY "runAt" ASC;

-- Failed jobs
SELECT id, type, attempts, "lastError", "updatedAt"
FROM "BackgroundJob"
WHERE status = 'FAILED'
ORDER BY "updatedAt" DESC;

-- Jobs by status
SELECT status, COUNT(*)
FROM "BackgroundJob"
GROUP BY status;
```

### Admin API (TODO: Not yet implemented)

Future enhancement: `/api/admin/jobs` endpoint to view/retry failed jobs via UI.

### Docker Logs

```bash
# Follow worker logs
docker-compose logs -f worker

# View last 100 lines
docker-compose logs --tail=100 worker
```

### Worker Health Check

```bash
# Check if worker is running
docker-compose ps worker

# Check worker resource usage
docker stats adno-worker
```

## Configuration Reference

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `WORKER_ID` | `worker-{random}` | Unique identifier for this worker |
| `POLL_INTERVAL_MS` | `5000` | How often to check for new jobs (ms) |
| `MAX_CONCURRENT_JOBS` | `3` | Max jobs to process simultaneously |
| `LOCK_TIMEOUT_MS` | `300000` | Job lock expiry (5 minutes) |
| `OPENAI_MAX_TOKENS_PER_MINUTE` | `90000` | Azure OpenAI token quota |
| `OPENAI_MAX_REQUESTS_PER_MINUTE` | `60` | Azure OpenAI request quota |
| `OPENAI_MAX_COST_PER_HOUR` | `5.0` | Safety limit in USD |
| `OPENAI_TOKEN_COST_PER_1K` | `0.06` | GPT-4 cost per 1k tokens |

## Troubleshooting

### Worker won't start

```bash
# Check database connection
docker-compose exec postgres psql -U adno -d adno_dev -c "SELECT 1;"

# Check migrations
npm run prisma:migrate

# Check dependencies
npm install
```

### Jobs not processing

```bash
# Check if worker is claiming jobs
docker-compose logs worker | grep "Claimed"

# Check for rate limiting
docker-compose logs worker | grep "Rate limited"

# Manually trigger job processing (requires running worker)
# (No manual trigger implemented yet - workers poll automatically)
```

### Rate limit errors

**Symptoms:** Logs show `Rate limited, waiting...` frequently

**Solutions:**
1. Increase `OPENAI_MAX_TOKENS_PER_MINUTE` (if you have higher Azure quota)
2. Decrease `MAX_CONCURRENT_JOBS` (process fewer jobs in parallel)
3. Increase `POLL_INTERVAL_MS` (check less frequently)

### Stale jobs

**Symptoms:** Jobs stuck in RUNNING status for >5 minutes

**Cause:** Worker crashed without graceful shutdown

**Auto-recovery:** Next poll cycle releases stale jobs automatically

**Manual fix:**
```sql
UPDATE "BackgroundJob"
SET status = 'PENDING', "lockedAt" = NULL, "lockedBy" = NULL
WHERE status = 'RUNNING' AND "lockedAt" < NOW() - INTERVAL '5 minutes';
```

### High costs

**Monitor costs:**
```bash
docker-compose logs worker | grep "hourlyCost"
```

**Reduce costs:**
1. Lower `OPENAI_MAX_COST_PER_HOUR`
2. Use GPT-3.5 instead of GPT-4 (update `OPENAI_TOKEN_COST_PER_1K` to `0.002`)
3. Reduce `MAX_CONCURRENT_JOBS`

## Deployment

### Docker Compose (Recommended)

```yaml
services:
  worker:
    build: .
    command: npm run start:worker
    environment:
      DATABASE_URL: postgresql://user:pass@postgres:5432/db
      WORKER_ID: worker-prod-1
      ENCRYPTION_KEY: ${ENCRYPTION_KEY}
    restart: unless-stopped
```

### Kubernetes

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: adno-worker
spec:
  replicas: 3  # Horizontal scaling
  selector:
    matchLabels:
      app: adno-worker
  template:
    metadata:
      labels:
        app: adno-worker
    spec:
      containers:
      - name: worker
        image: adno:latest
        command: ["npm", "run", "worker"]
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: adno-secrets
              key: database-url
        - name: WORKER_ID
          valueFrom:
            fieldRef:
              fieldPath: metadata.name  # Use pod name as worker ID
```

### Systemd (Bare Metal)

```ini
[Unit]
Description=ADNO Background Worker
After=postgresql.service

[Service]
Type=simple
User=adno
WorkingDirectory=/opt/adno
Environment=NODE_ENV=production
Environment=DATABASE_URL=postgresql://...
ExecStart=/usr/bin/npm run start:worker
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

## Development

### Running Tests

```bash
# Run all tests
npm test

# Run worker tests only
npm test -- src/worker/
```

### Debugging

```bash
# Enable Node.js inspector
npm run worker:dev -- --inspect

# Attach debugger in VS Code
# (Add breakpoints in src/shared/jobs/suggestion.service.ts or src/worker/job-worker.ts)
```

### Simulating Jobs

```typescript
// In your test file or REPL
import { backgroundJobRepository } from '@shared/repositories/background-job.repository'

await backgroundJobRepository.enqueueJob({
  type: 'CLARITY_SUGGESTION',
  payload: { candidateId: 'your-candidate-id' }
})
```

## Next Steps

- [ ] Add `/api/admin/jobs` endpoint for viewing failed jobs in UI
- [ ] Add Prometheus metrics export
- [ ] Add Sentry error tracking integration
- [ ] Add job priority queue (high/low priority)
- [ ] Add scheduled jobs (cron-like functionality)
- [ ] Add job timeout configuration per job type

## Architecture Decisions

**Why polling instead of triggers?**
- Simpler: No additional infrastructure (no Redis, no message queue)
- Docker-friendly: Just add a container
- PostgreSQL-native: Leverages existing database
- Proven pattern: Used by Sidekiq, Celery, etc.

**Why not `unstable_after`?**
- Experimental API (may change/break)
- Serverless timeout limits (30s on Vercel Hobby)
- No retry/backoff support
- Poor observability

**Why not external queue (Redis/RabbitMQ)?**
- Complexity: Another service to manage
- Cost: Hosted Redis/RabbitMQ isn't free
- Overkill: Job volume is low (< 100/min)
- PostgreSQL is already available and reliable

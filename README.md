## adno

adno keeps Azure DevOps backlogs naturally clear—one effortless decision at a time.

### Purpose

Backlogs drift from clarity. Titles become shorthand, descriptions collect cruft, and acceptance criteria lose structure. adno restores alignment without adding process.

The product introduces micro-validation: show a single work item field with just enough context and ask a binary question—*Is this clear?* Users tap **Yes** or **No**. “No” responses trigger silent refinement (often powered by AI) and re-presentation later. “Yes” responses reinforce what “good” looks like. The loop keeps teams in-sync while the system learns to write better support material behind the scenes.

### Stack

- Next.js (App Router, TypeScript)
- Tailwind CSS v4 + shadcn/ui primitives
- Prisma ORM targeting a SQL (PostgreSQL) database

### Project Layout

```
src/
├── shared/              # Runtime-agnostic domain logic (Prisma, services, jobs, env)
│   ├── env.ts
│   ├── db.ts
│   ├── repositories/
│   ├── services/
│   ├── jobs/
│   └── suggestions/
├── web/                 # Next.js application (re-exported to src/app via junction)
│   ├── app/             # Route groups, layouts, server actions
│   ├── actions/         # next-safe-action clients
│   ├── auth/            # NextAuth configuration
│   ├── components/      # UI primitives and feature components
│   └── utils/
├── worker/              # Background worker entrypoint + job handler registry
│   ├── job-worker.ts
│   └── rate-limiter.ts
└── app/ → web/app       # Directory junction so Next.js can resolve routes
```

All UI imports use `@web/*`, shared logic uses `@shared/*`, and worker code uses `@worker/*`. Type-safe environment access lives in `src/shared/env.ts`.

### Prerequisites

- Node.js 20+ and npm
- A PostgreSQL instance (Docker works great for local dev)
- Azure DevOps Personal Access Token (Work Items – Read)
- (Optional) Azure OpenAI resource + API key if you want automated clarity scoring
- The following environment variables:
  - `DATABASE_URL`
  - `ENCRYPTION_KEY` (base64 32-byte key; generate with `openssl rand -base64 32`)
  - `NEXTAUTH_SECRET` (any strong secret for NextAuth JWTs)

### Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start PostgreSQL**
   ```bash
   docker compose up -d
   ```

3. **Create `.env.local`**
   ```bash
   cp .env.example .env.local
   ```
   Populate it with `DATABASE_URL`, `ENCRYPTION_KEY`, and `NEXTAUTH_SECRET`. (Azure DevOps values are collected inside the setup wizard.)

4. **Run database migrations**
   ```bash
   npx prisma migrate deploy
   ```

5. **Launch the dev server**
   ```bash
   npm run dev
   ```

6. **Complete the first-run wizard**

   Browse to `http://localhost:3000`. Because no users exist yet, the app automatically loads the setup wizard at `/setup` where you:
   - Provide Azure DevOps organization/project/team
   - Enter your Personal Access Token (PAT) — stored encrypted with AES-256-GCM
   - Create the first administrator account (email + password)
   - Trigger the initial backlog sync

   Once the sync finishes, setup is marked complete.

7. **Sign in**

   After setup completes, you'll be redirected to `/login`. Sign in with the admin credentials you created during setup. The application uses NextAuth.js v5 with JWT sessions and Argon2 password hashing for security.

### Manual Sync

After signing in as an admin, visit `http://localhost:3000/settings` to:
- View sync status and Azure DevOps configuration
- Update connection settings (organization, project, team, PAT)
- Manually trigger a sync of work items from Azure DevOps

Regular users can see high-level workspace status, but only administrators can change the connection or trigger syncs.

### Background Workers & Agent Management

**adno** includes a production-grade background job system with dedicated worker processes for asynchronous tasks. The system supports multiple agent types that can be scaled independently.

#### Starting Workers with Docker Compose

The default `docker-compose.yml` includes three services:

```bash
# Start all services (postgres + web + 2 workers)
docker compose up -d

# View logs from all workers
docker compose logs -f worker-clarity worker-sync

# Scale a specific worker type
docker compose up -d --scale worker-clarity=3

# Stop all services
docker compose down
```

**Services included:**
- **postgres** - PostgreSQL 16 database
- **web** - Next.js application on port 3000
- **worker-clarity** - Handles `CLARITY_SUGGESTION` jobs (AI-powered suggestions)
- **worker-sync** - Handles `ADO_SYNC` jobs (background Azure DevOps syncs)

#### Agent Types

1. **CLARITY_SUGGESTION** - Generates AI-powered suggestions for work items with low clarity scores
2. **ADO_SYNC** - Synchronizes Azure DevOps work items in the background (instead of blocking the UI)

Each agent type can be enabled/disabled and configured independently from the admin UI at `/settings/agents`.

#### Worker Configuration

Workers are configured via environment variables in `docker-compose.yml`:

```yaml
environment:
  WORKER_ID: worker-clarity-1              # Unique worker identifier
  WORKER_TYPES: CLARITY_SUGGESTION         # Comma-separated job types to handle
  POLL_INTERVAL_MS: 5000                   # Job polling frequency (5 seconds)
  MAX_CONCURRENT_JOBS: 3                   # Parallel job limit
  LOCK_TIMEOUT_MS: 300000                  # Stale job recovery timeout (5 min)

  # For CLARITY_SUGGESTION workers only:
  OPENAI_MAX_TOKENS_PER_MINUTE: 90000      # Rate limiting
  OPENAI_MAX_REQUESTS_PER_MINUTE: 60
  OPENAI_MAX_COST_PER_HOUR: 5.0
```

#### Admin Controls

Admins can manage workers at `http://localhost:3000/settings/agents`:

- **View real-time stats** - Active workers, jobs processed, queue depth, avg processing time
- **Enable/Disable agents** - Prevent workers from claiming new jobs (active jobs finish gracefully)
- **Adjust concurrency** - Change how many jobs run in parallel (1-10) without restarting
- **Manual triggers** - Enqueue jobs immediately (e.g., "Sync Now" button)
- **Retry failed jobs** - Bulk retry all failed jobs for a specific agent type
- **Purge completed jobs** - Clean up old job records from the database

#### Health Checks

Each worker exposes a health check endpoint at port 3001:

```bash
curl http://localhost:3001/health
```

Returns:
```json
{
  "status": "healthy",
  "workerId": "worker-clarity-1",
  "agentType": "CLARITY_SUGGESTION",
  "enabled": true,
  "activeJobs": 2,
  "concurrency": 3,
  "timestamp": "2025-11-08T12:34:56.789Z"
}
```

Docker Compose uses this for automatic health monitoring and restarts.

#### Development Mode

For local development without Docker:

```bash
# Terminal 1: Start web app
npm run dev

# Terminal 2: Start clarity worker
npm run worker:dev

# Optional Terminal 3: Start sync worker
WORKER_TYPES=ADO_SYNC npm run worker:dev
```

The `worker:dev` script uses `tsx` to run TypeScript directly without compilation.

### Tests & linting

- Static analysis: `npm run lint`
- Unit tests (mocked Azure OpenAI): `npm run test`

### AI clarity scoring (optional)

The review experience can display a Clarity Score, rationale, and rule violations powered by Azure OpenAI. To enable it:

1. Navigate to **Settings → Azure DevOps** (admin only).
2. In the **Clarity scoring** card, toggle the feature on and provide:
   - Azure OpenAI endpoint URL (e.g., `https://your-resource.openai.azure.com/`)
   - Deployment name (e.g., `gpt-4o-mini` or `gpt-4o`)
   - Azure OpenAI API key (stored encrypted at rest)
3. Select the clarity rules you want enforced (defaults follow INVEST, Definition of Ready, and unambiguous wording guidance).

Once saved, every synced work item is automatically scored and cached. Reviewers can request a fresh score at any time via the **Rescore clarity** button in the review UI. If you rotate Azure OpenAI credentials, just paste the new key and rescore as needed.

_Tip:_ You can override the API version with `AZURE_OPENAI_API_VERSION` in your environment if you need a different preview.

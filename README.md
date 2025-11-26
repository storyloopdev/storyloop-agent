## adno

 adno keeps Azure DevOps backlogs naturally clear - one effortless decision at a time.

### Purpose

Backlogs drift from clarity. Titles become shorthand, descriptions collect cruft, and acceptance criteria lose structure. adno restores alignment without adding process.

The product introduces micro-validation: show a single work item field with just enough context and ask a binary question - *Is this clear?* Users tap **Yes** or **No**. "No" responses trigger silent refinement (often powered by AI) and re-presentation later. "Yes" responses reinforce what "good" looks like. The loop keeps teams in-sync while the system learns to write better support material behind the scenes.

### Stack

- Next.js 16 (App Router, TypeScript, React Server Components)
- Tailwind CSS v4 + shadcn/ui primitives
- Supabase (PostgreSQL + Authentication)

### Project Layout

```
src/
├── shared/              # Runtime-agnostic domain logic (services, jobs, env)
│   ├── env.ts
│   ├── services/
│   ├── jobs/
│   └── suggestions/
├── web/                 # Next.js application (re-exported to src/app via junction)
│   ├── app/             # Route groups, layouts, server actions
│   ├── actions/         # next-safe-action clients
│   ├── auth/            # Supabase Auth guards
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
- A Supabase project (https://supabase.com)
- Azure DevOps Personal Access Token (Work Items - Read)
- (Optional) Azure OpenAI resource + API key if you want automated suggestion scoring
- The following environment variables:
  - `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public anon key
  - `SUPABASE_SERVICE_ROLE_KEY` - Service role key (admin access)
  - `DATABASE_URL` - PostgreSQL connection string from Supabase
  - `ENCRYPTION_KEY` (base64 32-byte key; generate with `openssl rand -base64 32`)

### Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create `.env.local`**
   ```bash
   cp .env.example .env.local
   ```
   Populate it with Supabase credentials, `DATABASE_URL`, and `ENCRYPTION_KEY`. (Azure DevOps values are collected during first-run registration.)

3. **Run database migrations**
   ```bash
   npm run db:reset
   ```
   This resets your local database and applies all migrations. See [MIGRATIONS.md](MIGRATIONS.md) for details.

4. **Launch the dev server**
   ```bash
   npm run dev
   ```

5. **Sign in with OAuth**

   Browse to `http://localhost:3000/login` and click **Continue with GitHub** or **Continue with Microsoft**:
   - OAuth providers handle authentication (no passwords to manage)
   - First user is automatically assigned as OWNER of a new workspace
   - You'll be prompted to complete your profile (name, username)
   - After profile completion, you're redirected to `/review`

6. **Configure Azure DevOps (optional)**

   Once signed in, navigate to `/settings/ado` to connect your Azure DevOps account:
   - Enter your Azure DevOps organization name, project, team, and Personal Access Token (PAT)
   - PAT is stored encrypted with AES-256-GCM
   - Trigger manual sync to import work items

### Manual Sync

After signing in as an admin, visit `http://localhost:3000/settings` to:
- View sync status and Azure DevOps configuration
- Update connection settings (Azure DevOps org, project, team, PAT)
- Manually trigger a sync of work items from Azure DevOps

Regular users can see high-level workspace status, but only administrators can change the connection or trigger syncs.

### Background Workers & Agent Management

**adno** includes a production-grade background job system with dedicated worker processes for asynchronous tasks. The system supports multiple agent types that can be scaled independently.

#### Starting Workers

```bash
# Terminal 1: Start web app
npm run dev

# Terminal 2: Start suggestion worker
npm run worker:dev

# Optional Terminal 3: Start fetcher worker
WORKER_TYPES=FETCHER npm run worker:dev
```

The `worker:dev` script uses `tsx` to run TypeScript directly without compilation.

#### Agent Types

1. **SUGGESTION** - Generates AI-powered suggestions for work items with low suggestion scores
2. **FETCHER** - Synchronizes Azure DevOps work items in the background (instead of blocking the UI)
3. **APPLY** - Applies approved suggestions back to Azure DevOps

Each agent type can be enabled/disabled and configured independently from the admin UI at `/settings/agents`.

#### Worker Configuration

Workers are configured via environment variables:

```bash
# Worker Identity
WORKER_ID=worker-suggestion-1                 # Unique worker identifier (auto-generated if not set)
WORKER_TYPES=SUGGESTION                       # Comma-separated list of job types to process

# Polling & Concurrency
POLL_INTERVAL_MS=5000                         # How often to check for new jobs (default: 5s)
MAX_CONCURRENT_JOBS=3                         # Max jobs to process in parallel (default: 3)
LOCK_TIMEOUT_MS=300000                        # Job lock timeout for crash recovery (default: 5 min)

# OpenAI Rate Limiting (for SUGGESTION workers)
OPENAI_MAX_TOKENS_PER_MINUTE=90000
OPENAI_MAX_REQUESTS_PER_MINUTE=60
OPENAI_MAX_COST_PER_HOUR=5.0
OPENAI_TOKEN_COST_PER_1K=0.06

# Health Check
HEALTH_PORT=3001                              # HTTP health check endpoint port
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
  "workerId": "worker-suggestion-1",
  "agentType": "SUGGESTION",
  "enabled": true,
  "activeJobs": 2,
  "concurrency": 3,
  "timestamp": "2025-11-08T12:34:56.789Z"
}
```

### Tests & linting

- Static analysis: `npm run lint`
- Unit tests (mocked Azure OpenAI): `npm run test`

### AI suggestion scoring (optional)

The review experience can display a Suggestion Score, rationale, and rule violations powered by Azure OpenAI. To enable it:

1. Navigate to **Settings → Azure DevOps** (admin only).
2. In the **AI Suggestions** card, toggle the feature on and provide:
   - Azure OpenAI endpoint URL (e.g., `https://your-resource.openai.azure.com/`)
   - Deployment name (e.g., `gpt-4o-mini` or `gpt-4o`)
   - Azure OpenAI API key (stored encrypted at rest)
3. Select the suggestion rules you want enforced (defaults follow INVEST, Definition of Ready, and unambiguous wording guidance).

Once saved, every synced work item is automatically scored and cached. Reviewers can request a fresh score at any time via the **Rescore** button in the review UI. If you rotate Azure OpenAI credentials, just paste the new key and rescore as needed.

_Tip:_ You can override the API version with `AZURE_OPENAI_API_VERSION` in your environment if you need a different preview.

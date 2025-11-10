# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**adno** is a micro-validation tool for Azure DevOps backlogs. It presents work item fields (Title, Description, Acceptance Criteria) one at a time and asks users a binary clarity question: "Is this clear?" The product uses a swipe-style interface where users vote Yes/No, with "No" votes triggering silent refinement.

## Technology Stack

- **Next.js 16** (App Router, React Server Components)
- **TypeScript** with strict mode enabled
- **Prisma ORM** targeting PostgreSQL
- **Tailwind CSS v4** with shadcn/ui components (New York style)
- **React 19.2** with concurrent features (useTransition)

## Development Commands

```bash
# Install dependencies
npm install

# Start PostgreSQL database with Docker
docker-compose up -d

# Run database migrations (first time setup)
DATABASE_URL="postgresql://adno:development@localhost:5432/adno_dev" npx prisma migrate dev

# Generate Prisma client (required after schema changes)
npm run prisma:generate

# Development server (localhost:3000)
npm run dev

# Production build
npm run build

# Start production server
npm start

# Lint code
npm run lint

# Open Prisma Studio to view/edit data
npx prisma studio

# Stop database
docker-compose down
```

## Database Setup

The application requires a PostgreSQL database. For local development:

1. **Start Docker Compose**: `docker-compose up -d` (starts PostgreSQL on port 5432)
2. **Copy environment variables**: `cp .env.example .env.local` and fill in Azure DevOps credentials
3. **Run migrations**: `DATABASE_URL="postgresql://adno:development@localhost:5432/adno_dev" npx prisma migrate dev`
4. **Complete setup wizard**: Visit `http://localhost:3000/setup` on first run

The database connection is managed in `src/lib/db.ts`. All data access code requires a valid database connection - there is no mock fallback in production mode.

## Architecture

### Overall Pattern

The application follows a **layered architecture** with clear separation of concerns:

```
Client Components (UI)
         ↓
Server Actions (next-safe-action)
         ↓
Services (business logic)
         ↓
Repositories (data access)
         ↓
Prisma (ORM)
         ↓
PostgreSQL (database)
```

### Route Groups

The Next.js app uses three route groups to organize pages by authentication state:

1. **`(auth)`**: Unauthenticated routes with minimal layout
   - `/login` - Credentials sign-in with NextAuth

2. **`(setup)`**: First-run wizard (public, but redirects if setup is complete)
   - `/setup` - Multi-step onboarding: ADO connection + admin account creation + initial sync

3. **`(app)`**: Authenticated routes with navigation shell
   - `/review` - Main clarity review interface (swipe yes/no)
   - `/settings` - Admin-only settings and manual sync trigger

### Route Protection and API Conventions

**Middleware-Based Protection** (`src/middleware.ts`):

All routes are protected by Next.js middleware that enforces authentication and authorization:

- **Public routes**: `/login`, `/register`, `/api/auth/*` - No authentication required
- **Authenticated routes**: All routes under `(app)` - Requires valid session
- **Admin-only UI routes**: `/settings/*` - Requires ADMIN role, redirects non-admins to `/review`
- **Admin-only API routes**: `/api/admin/*` - Requires ADMIN role, returns 401/403 for non-admins

**Route Naming Conventions**:

- **`/settings/*`**: Admin UI pages (Server Components + Client Components)
  - `/settings/ado` - Azure DevOps configuration
  - `/settings/agents` - Background worker management
  - `/settings/users` - User management
  - Use Server Actions for mutations
  - Protected by middleware (role check)

- **`/api/admin/*`**: Admin REST API endpoints (for external tools, debugging, or programmatic access)
  - `/api/admin/jobs` - Job stats, failed jobs, manual processing
  - Returns JSON responses
  - Protected by middleware (role check)
  - Useful for manual testing, debugging, or future integrations

**Security by Convention**:
- Never manually check `session.user.role === 'ADMIN'` in route handlers
- All role checks are handled by middleware.ts
- Server Actions use `adminAction` client for automatic role verification
- Routes are protected at the infrastructure level, not in business logic

### Authentication Flow

**NextAuth.js v5** handles all authentication with the following setup:

- **Provider**: Credentials provider with email/password
- **Session Strategy**: JWT tokens (no database sessions)
- **Password Hashing**: Argon2 (via `@node-rs/argon2`)
- **Middleware**: `src/middleware.ts` protects routes and handles redirects:
  - Redirects to `/setup` if setup is incomplete
  - Redirects to `/login` for unauthenticated users accessing `(app)` routes
  - Redirects to `/review` for authenticated users accessing `/login`
- **Role-Based Access**: Users have `role` field (USER/ADMIN) for authorization

**Auth Configuration**: `src/lib/auth.config.ts` defines NextAuth options
**Auth Service**: `src/lib/services/auth.service.ts` handles registration, credential verification, and user queries

### Server Actions Pattern

All server actions use **next-safe-action** for type-safe, validated actions with automatic error handling:

```typescript
// Three action clients with different auth requirements
publicAction    // No auth required (setup wizard)
authAction      // Requires authenticated session
adminAction     // Requires authenticated session + ADMIN role
```

**Benefits**:
- Automatic Zod validation with typed `parsedInput`
- Context injection (`ctx.userId`, `ctx.session`, `ctx.user`)
- Consistent error handling (thrown errors become safe action errors)
- No manual `try-catch` or `safeParse()` boilerplate
- Type-safe actions with full TypeScript inference

**Example**:
```typescript
export const voteYes = authAction
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // ctx.userId is guaranteed to exist
    // payload is validated and typed
    await voteRepository.create({
      candidateId: payload.candidateId,
      resolution: 'YES',
      reviewerId: ctx.userId,
    })
  })
```

**Configuration**: `src/lib/actions.ts` defines the three action clients with middleware

### Repository Pattern

All database access goes through **repository classes** that extend `BaseRepository`:

- **`candidate.repository.ts`**: CRUD for candidates, status updates, field queries
- **`vote.repository.ts`**: Vote creation, candidate vote history, vote statistics
- **`user.repository.ts`**: User lookup, registration, authentication checks
- **`setup.repository.ts`**: ADO configuration management, setup state

**Benefits**:
- Single responsibility (one repository per model)
- Centralized database error handling
- Easier testing (can mock repositories)
- Consistent API across all data access

**Base Repository**: `src/lib/repositories/base.repository.ts` provides shared Prisma client and error handling

### Service Layer

Business logic lives in **service classes** that orchestrate repositories:

- **`auth.service.ts`**: User registration, password verification, session management
- **`setup.service.ts`**: ADO connection testing, configuration management, setup flow
- **`sync.service.ts`**: Azure DevOps sync orchestration (fetch → transform → upsert)

**Benefits**:
- Keeps server actions thin (just validation + service calls)
- Reusable business logic across multiple actions
- Clear separation from data access layer

### Data Flow: Azure DevOps → Review

1. **Azure DevOps API**: `lib/ado/ado-client.ts` fetches work items using WIQL queries and batch APIs
2. **Sync Service**: `lib/services/sync.service.ts` orchestrates syncing work items to local database (upsert logic via repositories)
3. **Feed Layer**: `lib/feed.ts` queries database for next pending candidate (uses `candidate.repository`)
4. **Review Client**: `src/app/(app)/review/ReviewClient.tsx` handles UI state, keyboard bindings, and vote submissions
5. **Server Actions**: `src/app/(app)/review/actions.ts` uses `authAction` to validate and persist votes
6. **Vote Repository**: Persists vote records and updates candidate status
7. **Database**: PostgreSQL via Prisma stores candidates, votes, users, and ADO configuration

### Security

- **PAT Token Encryption**: Azure DevOps tokens encrypted with AES-256-GCM before storage (`lib/crypto/encryption.ts`)
- **Password Hashing**: Argon2 for user passwords (industry best practice)
- **Environment Variables**: Encryption key (`ENCRYPTION_KEY`) and auth secret (`NEXTAUTH_SECRET`) required
- **Role-Based Access**: Admin-only actions use `adminAction` client for automatic role verification
- **Session Security**: JWT tokens with secure defaults, httpOnly cookies

### Core Data Models

The Prisma schema (`prisma/schema.prisma`) defines:

- **User**: Authentication with `email`, `name`, `passwordHash` (Argon2), `role` (USER/ADMIN)
- **Candidate**: Work item with `title`, `description`, `acceptanceCriteria`, `field` (which field is being reviewed), `status` (PENDING/ACCEPTED/NEEDS_REVISION), `clarityScore`, `isSuggestion`, and `adoWorkItemId` (link to ADO)
- **Vote**: Records user decisions with `resolution` (YES/NO), `candidateId` foreign key, and optional `reviewerId` (tracks who voted)
- **ADOConfiguration**: Stores Azure DevOps connection details (`organization`, `project`, `team`, `patTokenEncrypted` (AES-256-GCM), `lastSyncAt`, `itemCount`, `setupComplete`)
- **Field enum**: TITLE, DESCRIPTION, ACCEPTANCE_CRITERIA
- **CandidateStatus enum**: PENDING, ACCEPTED, NEEDS_REVISION
- **VoteResolution enum**: YES, NO
- **UserRole enum**: USER, ADMIN

### Azure DevOps Integration

The ADO client (`src/lib/ado/ado-client.ts`) handles:

- **Authentication**: Basic auth with PAT token (Base64 encoded)
- **Work Item Query**: WIQL query for User Stories, Tasks, Bugs, PBIs not in Done/Closed/Removed state
- **Batch Fetching**: Fetches up to 200 work items per batch with required fields
- **HTML Stripping**: Converts ADO's HTML description/acceptance criteria to plain text (`stripHtml` utility)
- **Field Mapping**: Maps ADO fields to Candidate model with context metadata
- **Encryption**: PAT tokens encrypted before database storage using AES-256-GCM

Required ADO API permissions:
- Work Items: Read

**Related files**:
- `src/lib/ado/ado-client.ts` - API client implementation
- `src/lib/ado/ado-types.ts` - TypeScript types for ADO API responses
- `src/lib/crypto/encryption.ts` - Token encryption/decryption utilities

### Type System

TypeScript types are centralized in `src/lib/types.ts`:

- Base types mirror Prisma enums but use string literals for client compatibility
- `ReviewCandidate` extends `Candidate` with `activeFieldValue` (the currently reviewed field's text)
- `VotePayload` and `VoteResponse` define server action contracts

### Component Structure

```
src/app/
├── (auth)/                    # Unauthenticated routes
│   ├── layout.tsx             # Minimal layout for auth pages
│   └── login/
│       └── page.tsx           # Login page with credentials form
├── (setup)/                   # First-run wizard routes (public)
│   └── setup/
│       ├── page.tsx           # Setup wizard landing page (server component)
│       ├── SetupWizard.tsx    # Client component: multi-step form with connection testing
│       └── actions.ts         # Server Actions: completeSetup (publicAction)
├── (app)/                     # Authenticated routes
│   ├── layout.tsx             # App shell with navigation (checks auth)
│   ├── review/
│   │   ├── page.tsx           # Server Component: fetches initial candidate, renders ReviewClient
│   │   ├── ReviewClient.tsx   # Client Component: manages state, keyboard bindings, vote transitions
│   │   ├── actions.ts         # Server Actions: voteYes/voteNo (authAction)
│   │   ├── loading.tsx        # Loading skeleton during navigation
│   │   └── error.tsx          # Error boundary with retry
│   └── settings/
│       ├── page.tsx           # Settings page (server component) shows ADO config and sync info
│       ├── SettingsClient.tsx # Client component: manual sync trigger with progress
│       └── actions.ts         # Server Actions: manualSync, updateConnection (adminAction)
└── page.tsx                   # Root redirect (handles initial routing based on setup/auth state)

src/components/
├── TopBar.tsx        # Branding header
├── FieldPill.tsx     # Field type indicator chip
├── FieldSection.tsx  # Displays active field with markdown rendering
├── ContextPanel.tsx  # Shows work item metadata (sprint, owner, etc.)
├── VoteControls.tsx  # Yes/No buttons with keyboard shortcuts display
└── ui/               # shadcn/ui primitives

src/lib/
├── actions.ts                      # Safe action clients: publicAction, authAction, adminAction
├── auth.config.ts                  # NextAuth.js configuration
├── db.ts                           # Prisma client singleton
├── feed.ts                         # getNextCandidate() from database (uses candidate.repository)
├── types.ts                        # Shared TypeScript types and interfaces
├── a11y.ts                         # Keyboard binding registration helpers
├── format.ts                       # Markdown/text formatting utilities
├── ado/
│   ├── ado-client.ts               # Azure DevOps API client
│   └── ado-types.ts                # ADO API response types
├── crypto/
│   ├── encryption.ts               # AES-256-GCM encryption for PAT tokens
│   └── password.ts                 # Argon2 password hashing utilities
├── repositories/
│   ├── base.repository.ts          # Base class with shared Prisma client
│   ├── candidate.repository.ts     # Candidate CRUD operations
│   ├── vote.repository.ts          # Vote CRUD operations
│   ├── user.repository.ts          # User CRUD operations
│   └── setup.repository.ts         # ADO configuration CRUD
├── services/
│   ├── auth.service.ts             # Authentication business logic
│   ├── setup.service.ts            # Setup workflow orchestration
│   └── sync.service.ts             # ADO sync orchestration
└── validations/
    ├── setup.ts                    # Zod schemas for setup wizard
    └── review.ts                   # Zod schemas for review actions

src/middleware.ts     # Next.js middleware: setup check, auth guard, role-based redirects
```

### Keyboard Bindings

The review interface supports multiple keyboard shortcuts (registered in `ReviewClient.tsx` via `lib/a11y.ts`):

- **Yes vote**: `y`, `Enter`, `→` (ArrowRight)
- **No vote**: `n`, `Escape`, `←` (ArrowLeft)

### State Management

- **Server state**: Next.js Server Actions with `useTransition` for pending states
- **Client state**: `useState` for current candidate and error messages
- **No global state library**: All state is local to `ReviewClient` or passed via props

## Path Aliases

The project uses `@/*` aliases (configured in `tsconfig.json` and `components.json`):

- `@/components` → `src/components`
- `@/lib` → `src/lib`
- `@/app` → `src/app`

## Styling Approach

- **Tailwind CSS v4** with PostCSS integration
- **shadcn/ui** components use "New York" style with `zinc` base color
- **CSS variables** enabled for theme customization
- **Geist Sans** and **Geist Mono** fonts loaded via `next/font/google`
- Optional **prose.css** for markdown text styling

## Testing and Linting

The current setup uses ESLint with `eslint-config-next`. No testing framework is currently configured.

## Important Patterns

1. **Database required**: No mock fallback - application requires PostgreSQL connection via `DATABASE_URL`
2. **Server Actions use next-safe-action**: All actions in `actions.ts` files use `publicAction`, `authAction`, or `adminAction` clients
3. **Server Actions require 'use server'**: All actions in `actions.ts` files must use this directive at the top
4. **Client components require 'use client'**: `ReviewClient.tsx`, `SetupWizard.tsx`, `SettingsClient.tsx` need this directive
5. **Repository pattern**: All database access goes through repository classes, never direct Prisma calls in actions/components
6. **Service layer**: Business logic lives in services, keeping server actions thin (validation → service call → return)
7. **Authentication**: NextAuth.js v5 with JWT sessions, Argon2 password hashing, role-based access control
8. **Middleware-based protection**: `src/middleware.ts` handles all route guards - NEVER manually check roles in route handlers or API routes
9. **Route naming**: `/settings/*` for admin UI, `/api/admin/*` for REST API - both protected by middleware role checks
10. **Route groups**: Use `(auth)`, `(setup)`, `(app)` to organize pages by authentication state
11. **Markdown rendering**: Use `react-markdown` with `remark-gfm` for descriptions and acceptance criteria
12. **Motion and transitions**: Use React's `useTransition` for pending states during server actions
13. **Azure DevOps API**: Always use Basic auth with Base64-encoded PAT token, handle rate limiting and pagination
14. **Encryption**: PAT tokens encrypted with AES-256-GCM before storage, encryption key required in environment
15. **Sync strategy**: Manual sync only (no automatic background jobs in MVP)
16. **HTML stripping**: ADO fields come as HTML - use `stripHtml()` utility in ado-client.ts
17. **Upsert logic**: Sync updates existing candidates by `adoWorkItemId`, creates new ones if not found
18. **Error handling**: Throw errors in safe actions (they're automatically caught and returned as action errors)
19. **Type safety**: All actions fully typed with Zod schemas, no manual validation or type assertions needed

## Agent Management System

**adno** includes a production-grade agent management system for background job processing with multiple worker types.

### Architecture

The system follows a **multi-process architecture** with three separate services:

1. **Web Application** (Next.js) - User interface, admin controls, job enqueuing
2. **Worker Processes** (Node.js) - Background job processors that poll the database
3. **PostgreSQL Database** - Job queue and agent registry

### Agent Types

Workers are organized by **logical agent type**, not by container or process. Each agent type handles specific job categories:

- **CLARITY_SUGGESTION** - Generates AI-powered suggestions for candidates with low clarity scores
- **ADO_SYNC** - Synchronizes work items from Azure DevOps in the background

### Worker Configuration

Workers are configured via environment variables:

```bash
# Worker Identity
WORKER_ID=worker-clarity-1                    # Unique worker identifier (auto-generated if not set)
WORKER_TYPES=CLARITY_SUGGESTION               # Comma-separated list of job types to process

# Polling & Concurrency
POLL_INTERVAL_MS=5000                         # How often to check for new jobs (default: 5s)
MAX_CONCURRENT_JOBS=3                         # Max jobs to process in parallel (default: 3)
LOCK_TIMEOUT_MS=300000                        # Job lock timeout for crash recovery (default: 5 min)

# OpenAI Rate Limiting (for CLARITY_SUGGESTION workers)
OPENAI_MAX_TOKENS_PER_MINUTE=90000
OPENAI_MAX_REQUESTS_PER_MINUTE=60
OPENAI_MAX_COST_PER_HOUR=5.0
OPENAI_TOKEN_COST_PER_1K=0.06

# Health Check
HEALTH_PORT=3001                              # HTTP health check endpoint port
```

### Multi-Worker Deployment

The `docker-compose.yml` includes two worker services by default:

- **worker-clarity**: Handles `CLARITY_SUGGESTION` jobs (concurrency: 3)
- **worker-sync**: Handles `ADO_SYNC` jobs (concurrency: 1, longer timeout)

Workers can be scaled horizontally by running multiple instances with different `WORKER_ID` values.

### Admin UI

Admins can manage agents at `/settings/agents`:

- **View real-time stats**: Active workers, jobs processed, queue depth, avg processing time
- **Enable/Disable agents**: Block workers from claiming new jobs (existing jobs finish)
- **Adjust concurrency**: Dynamically change how many jobs run in parallel (1-10)
- **Manual triggers**: Enqueue jobs immediately (e.g., "Run Sync Now")
- **Retry failed jobs**: Requeue all failed jobs for a specific agent type
- **Purge data**: Delete completed jobs to clean up database

### Agent Lifecycle

1. **Registration** - Worker calls `agentRepository.register()` on startup with type and metadata
2. **Heartbeat** - Worker sends heartbeat every 30 seconds via `agentRepository.updateHeartbeat()`
3. **Config Polling** - Worker checks for `enabled` and `desiredConcurrency` changes every 30 seconds
4. **Job Processing** - Worker claims jobs with `FOR UPDATE SKIP LOCKED` (atomic, distributed-safe)
5. **Deregistration** - Worker marks itself `OFFLINE` during graceful shutdown

### Job Flow

```
Admin/User Action → Enqueue BackgroundJob (status: PENDING)
                           ↓
                  Worker polls database
                           ↓
              Worker claims job (status: RUNNING, lockedBy: worker-id)
                           ↓
                 Job handler executes
                           ↓
        Success: status → COMPLETED | Failure: retry with exponential backoff
```

### Retry Logic

Failed jobs are automatically retried with exponential backoff:

- **Attempt 1**: Retry after 1 second
- **Attempt 2**: Retry after 2 seconds
- **Attempt 3**: Retry after 4 seconds
- **After max attempts (3)**: Job marked `FAILED` permanently

Admins can manually retry failed jobs from the UI.

### Stale Job Recovery

Workers automatically release stale jobs (jobs locked longer than `LOCK_TIMEOUT_MS`):

- Every poll cycle, check for `RUNNING` jobs with `lockedAt < now - LOCK_TIMEOUT_MS`
- Reset to `PENDING` status to allow another worker to claim them
- Ensures jobs aren't lost if a worker crashes mid-processing

### Health Checks

Each worker exposes an HTTP health check endpoint at `http://localhost:3001/health`:

```json
{
  "status": "healthy",
  "workerId": "worker-clarity-1",
  "agentType": "CLARITY_SUGGESTION",
  "workerTypes": ["CLARITY_SUGGESTION"],
  "enabled": true,
  "activeJobs": 2,
  "concurrency": 3,
  "timestamp": "2025-11-08T12:34:56.789Z"
}
```

Docker Compose can use this for health checks to restart unhealthy workers.

### Agent Disable Behavior

When an agent type is disabled via the admin UI:

1. **Config update**: `enabled=false` written to all agents of that type
2. **Worker polling**: Workers detect change within 30 seconds
3. **Graceful stop**: Workers finish active jobs but claim no new ones
4. **Jobs remain queued**: Pending jobs stay in queue until agent re-enabled
5. **Re-enable**: Set `enabled=true` to resume processing

### Key Files

- **Repositories**:
  - `src/shared/repositories/agent.repository.ts` - Agent CRUD, heartbeat, stats
  - `src/shared/repositories/background-job.repository.ts` - Job queue operations
- **Services**:
  - `src/shared/services/agent-management.service.ts` - Admin operations (enable, disable, trigger, retry)
  - `src/shared/jobs/ado-sync.service.ts` - ADO sync job handler
  - `src/shared/jobs/suggestion.service.ts` - Clarity suggestion job handler
- **Worker**:
  - `src/worker/job-worker.ts` - Main worker loop, handler registry, health check server
  - `src/worker/rate-limiter.ts` - OpenAI token bucket rate limiter
- **Admin UI**:
  - `src/web/app/(app)/settings/agents/page.tsx` - Agents dashboard (server component)
  - `src/web/app/(app)/settings/agents/AgentsTab.tsx` - Interactive controls (client component)
  - `src/web/app/(app)/settings/actions.ts` - Server actions for agent management

### Adding New Agent Types

To add a new agent type:

1. **Extend enums** in `prisma/schema.prisma`:
   ```prisma
   enum AgentType {
     CLARITY_SUGGESTION
     ADO_SYNC
     MY_NEW_TYPE  // Add here
   }

   enum BackgroundJobType {
     CLARITY_SUGGESTION
     ADO_SYNC
     MY_NEW_TYPE  // Add here
   }
   ```

2. **Create job handler** in `src/shared/jobs/my-new-job.service.ts`:
   ```typescript
   export async function processMyNewJob(
     payload: MyJobPayload,
     context: JobContext
   ): Promise<JobResult> {
     // Your logic here
   }
   ```

3. **Register handler** in `src/worker/job-worker.ts`:
   ```typescript
   const jobHandlers = new Map<BackgroundJobType, JobHandler>([
     [BackgroundJobType.CLARITY_SUGGESTION, createSuggestionHandler()],
     [BackgroundJobType.ADO_SYNC, createAdoSyncHandler()],
     [BackgroundJobType.MY_NEW_TYPE, createMyNewHandler()],  // Add here
   ])
   ```

4. **Update admin UI** to support the new type in:
   - Server action schemas (`src/web/app/(app)/settings/actions.ts`)
   - AgentsTab component for display formatting

5. **Run migration**: `npx prisma db push` or `npx prisma migrate dev`

6. **Deploy worker** with `WORKER_TYPES=MY_NEW_TYPE`

## Adding New Components

When adding shadcn/ui components, the `components.json` configuration ensures they install to the correct locations with proper aliases and styling.

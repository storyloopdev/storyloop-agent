# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**adno** is a micro-validation tool for Azure DevOps backlogs. It presents work item fields (Title, Description, Acceptance Criteria) one at a time and asks users a binary clarity question: "Is this clear?" The product uses a swipe-style interface where users vote Yes/No, with "No" votes triggering silent refinement.

## Technology Stack

- **Next.js 16** (App Router, React Server Components)
- **TypeScript** with strict mode enabled
- **Supabase** (PostgreSQL + Authentication + Real-time)
- **Tailwind CSS v4** with shadcn/ui components (New York style)
- **React 19.2** with concurrent features (useTransition)

## Development Commands

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local
# Then fill in:
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
# - SUPABASE_SERVICE_ROLE_KEY
# - DATABASE_URL (Supabase PostgreSQL connection string)
# - Azure DevOps credentials
# - ENCRYPTION_KEY (for encrypting PAT tokens)

# Development server (localhost:3000)
npm run dev

# Production build
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Database Setup

The application uses **Supabase** for PostgreSQL database and authentication:

1. **Create a Supabase project** at https://supabase.com
2. **Copy environment variables** from Supabase dashboard to `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Public anon key
   - `SUPABASE_SERVICE_ROLE_KEY` - Service role key (admin access)
   - `DATABASE_URL` - PostgreSQL connection string
3. **Run migrations**: `npm run db:push` (see [MIGRATIONS.md](MIGRATIONS.md) for details)
4. **First user setup**: Visit `http://localhost:3000/login` and sign in with OAuth (GitHub/Microsoft). The first user is automatically assigned as OWNER of a new workspace

The database connection is managed via `@supabase/ssr` and `@supabase/supabase-js`. All data access uses Supabase client with proper authentication and RLS policies.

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
Supabase Query Helpers (src/lib/db/queries/)
         ↓
Supabase Client (@supabase/ssr)
         ↓
Supabase PostgreSQL + Auth
```

### Route Groups

The Next.js app uses two route groups to organize pages by authentication state:

1. **`(auth)`**: Unauthenticated routes with minimal layout
   - `/login` - Sign-in with OAuth (GitHub/Microsoft) or email/password
   - `/auth/callback` - OAuth callback handler
   - `/auth/complete-profile` - Profile completion for OAuth users

2. **`(app)`**: Authenticated routes with navigation shell
   - `/review` - Main clarity review interface (swipe yes/no)
   - `/settings` - Admin-only settings and manual sync trigger

### Route Protection and API Conventions

**Proxy-Based Protection** (`src/proxy.ts`):

All routes are protected by Next.js proxy middleware that enforces authentication and authorization:

- **Public routes**: `/login`, `/auth/callback`, `/auth/complete-profile`, `/api/auth/*` - No authentication required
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
- All role checks are handled by proxy.ts
- Server Actions use `adminAction` client for automatic role verification
- Routes are protected at the infrastructure level, not in business logic

### Authentication Flow

**Supabase Auth** handles all authentication with the following setup:

- **Providers**: OAuth (GitHub, Microsoft) or email/password authentication via Supabase Auth
- **Session Strategy**: Supabase manages sessions via secure HTTP-only cookies
- **User Storage**: Users stored in `auth.users` table (managed by Supabase)
- **User Metadata**: Role, name, and username stored in `user_metadata` JSONB field
- **OAuth Flow**:
  1. User clicks OAuth button on `/login` → Redirects to provider
  2. Provider redirects to `/auth/callback?code=...` with auth code
  3. Callback exchanges code for session, checks metadata completeness
  4. If missing name/username → redirect to `/auth/complete-profile`
  5. If no workspace membership → auto-assign to first workspace or create new one as OWNER
  6. Redirect to `/review` with full profile + workspace context
- **Proxy Middleware**: `src/proxy.ts` protects routes and handles redirects:
  - Refreshes Supabase session on every request
  - Redirects to `/login` for unauthenticated users accessing `(app)` routes
  - Redirects to `/review` for authenticated users accessing `/login`
- **Role-Based Access**: Users have `role` in `user_metadata` (USER/ADMIN) for authorization

**Auth Guards**: `src/lib/auth/guards.ts` provides `requireAuth()` and `requireAdmin()` helpers
**User Queries**: `src/lib/db/queries/users.ts` uses Supabase Auth Admin API to manage users

### Multi-Tenant Architecture

**adno** is a fully multi-tenant SaaS platform following the **SonarCloud pattern** where users belong to workspaces and all resources are workspace-scoped.

#### Workspace Model

- **Workspaces**: Top-level tenant isolation boundary
  - Each workspace has a unique `slug` (URL-friendly identifier)
  - Resources (candidates, votes, settings, jobs) are scoped to workspaces
  - Created via workspace creation dialog in the UI

- **Workspace Members**: Users can belong to multiple workspaces with different roles
  - **OWNER**: Full control, cannot be removed or have role changed
  - **ADMIN**: Can manage members, invitations, settings, and ADO configuration
  - **MEMBER**: Basic access to review interface and leaderboard

- **Workspace Context**: Tracked throughout the request lifecycle
  - Stored in cookie (`current_workspace_id`) via `lib/workspace/context.ts`
  - Also stored in `user_metadata.current_workspace_id` for persistence across sessions
  - Automatically injected into `authAction` and `adminAction` contexts as `ctx.workspaceId`
  - All query helpers accept `workspaceId` parameter for data isolation

#### Data Isolation

All resources are isolated by workspace using **Row-Level Security (RLS)** and query filtering:

```sql
-- Example RLS policy pattern
CREATE POLICY "Users can only access their workspace's candidates"
ON candidates FOR SELECT
USING (
  workspace_id IN (
    SELECT workspace_id FROM workspace_members
    WHERE user_id = auth.uid()
  )
);
```

**Query Helper Pattern**: All query helpers filter by `workspace_id`:
```typescript
export async function findCandidateById(
  candidateId: string,
  workspaceId: string
): Promise<Candidate | null> {
  const { data } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', candidateId)
    .eq('workspace_id', workspaceId)  // Workspace filter
    .single()
  return data
}
```

#### Workspace Context Flow

```
User Login
    ↓
Auth Middleware → Load current_workspace_id from cookie
    ↓
Auth Action Context → ctx.workspaceId injected
    ↓
Services → Accept workspaceId parameter
    ↓
Query Helpers → Filter by workspace_id
    ↓
Database → RLS policies enforce workspace boundary
```

#### Invitation System

New users join workspaces via **token-based invitations**:

1. **Admin creates invitation**: `/settings/workspace` → Invite member form
   - Requires ADMIN or OWNER role
   - Generates secure 32-byte random token
   - 7-day expiration window
   - Status: PENDING → ACCEPTED

2. **Invitee receives invitation link**: `/invitations/[token]`
   - Token validated (not expired, status PENDING)
   - Email must match authenticated user's email
   - Accept button adds user to workspace with specified role

3. **Invitation management**: Admins can revoke pending invitations

**Key Files**:
- `src/lib/db/queries/invitations.ts` - Invitation CRUD operations
- `src/app/(app)/settings/invitations/actions.ts` - Server actions for invitation management
- `src/app/(app)/invitations/[token]/page.tsx` - Invitation acceptance page

#### Workspace Management UI

- **Workspace Switcher**: Dropdown in top navigation bar
  - Shows all workspaces user belongs to with roles
  - Switch between workspaces (updates context cookie)
  - Create new workspace option

- **Workspace Settings**: `/settings/workspace` (ADMIN/OWNER only)
  - Member management table with inline role editing
  - Invite new members form (email + role)
  - Remove members (with safety checks)
  - Pending invitations table with revoke option

**Key Files**:
- `src/components/WorkspaceSwitcher.tsx` - Workspace dropdown component
- `src/components/CreateWorkspaceDialog.tsx` - Create workspace modal
- `src/app/(app)/settings/workspace/WorkspaceSettingsClient.tsx` - Member management UI

#### Workspace-Scoped Resources

All major resources are workspace-scoped:

- **Candidates**: Work items synced from Azure DevOps belong to workspace
- **Votes**: Clarity votes are scoped to workspace's candidates
- **Settings**: ADO configuration is per-workspace (`workspaces` table)
- **Background Jobs**: Jobs are workspace-specific (e.g., ADO sync for workspace X)
- **Sync Runs**: Sync history tracked per workspace
- **Point Events**: Gamification points are per user per workspace

**Background Jobs**: Workers are global but jobs are workspace-specific. Job payload includes `workspaceId` and workers fetch workspace context from related records (e.g., candidate's `workspace_id`).

#### Permission Checks

Permission checks happen at multiple layers:

1. **Middleware Layer**: `src/proxy.ts` enforces route-level authentication
2. **Action Layer**: `adminAction` client validates ADMIN/OWNER role
3. **Business Logic**: Services and actions enforce workspace-specific rules:
   - Cannot change your own role
   - Cannot remove yourself
   - Cannot modify/remove OWNER role
   - OWNER must transfer ownership before leaving (if other members exist)

**Example Safety Check**:
```typescript
export const updateMemberRoleAction = authAction
  .schema(UpdateMemberRoleSchema)
  .action(async ({ parsedInput: data, ctx }) => {
    // Check permissions
    const currentUserRole = await getUserRoleInWorkspace(ctx.userId, ctx.workspaceId)
    if (currentUserRole !== 'ADMIN' && currentUserRole !== 'OWNER') {
      throw new Error('Only admins and owners can update member roles')
    }

    // Safety checks
    if (data.userId === ctx.userId) {
      throw new Error('You cannot change your own role')
    }

    const targetUserRole = await getUserRoleInWorkspace(data.userId, ctx.workspaceId)
    if (targetUserRole === 'OWNER') {
      throw new Error('Cannot change the role of an owner')
    }

    await updateMemberRole(ctx.workspaceId, data.userId, data.role)
  })
```

#### Workspace Context Injection

Workspace context is automatically injected into server actions via middleware:

**`src/lib/actions.ts`**:
```typescript
export const authAction = createSafeActionClient()
  .use(async ({ next, clientInput, metadata }) => {
    const session = await requireAuth()
    const workspaceId = await getCurrentWorkspaceId()

    if (!workspaceId) {
      throw new Error('No workspace selected')
    }

    return next({
      ctx: {
        userId: session.user.id,
        session,
        user: session.user,
        workspaceId,  // Injected into all authAction contexts
      },
    })
  })
```

All actions using `authAction` or `adminAction` automatically receive `ctx.workspaceId` without manual context passing.

### Server Actions Pattern

All server actions use **next-safe-action** for type-safe, validated actions with automatic error handling:

```typescript
// Three action clients with different auth requirements
publicAction    // No auth required (registration)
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
    const supabase = await createServerSupabaseClient()
    await supabase.from('votes').insert({
      candidate_id: payload.candidateId,
      resolution: 'YES',
      reviewer_id: ctx.userId,
    })
  })
```

**Configuration**: `src/lib/actions.ts` defines the three action clients with middleware

### Query Helpers Pattern

All database access goes through **query helper modules** in `src/lib/db/queries/`:

- **`users.ts`**: User lookup via Supabase Auth Admin API, role management
- **`candidates.ts`**: CRUD for candidates, status updates, field queries
- **`votes.ts`**: Vote creation, candidate vote history, vote statistics
- **`settings.ts`**: ADO configuration management, setup state
- **`agents.ts`**: Background worker registration and management
- **`background-jobs.ts`**: Job queue operations (claim, complete, fail)
- **`sync-runs.ts`**: Sync history tracking
- **`point-events.ts`**: Gamification points tracking
- **`review-actions.ts`**: Audit trail for reviews

**Benefits**:
- Single responsibility (one module per table/domain)
- Uses Supabase client with RLS policies
- Type-safe with Supabase generated types
- Consistent API across all data access

**Supabase Clients**: `src/lib/db/supabase.ts` provides `createServerSupabaseClient()` and `createSupabaseAdminClient()`

### Service Layer

Business logic lives in **service classes** that orchestrate query helpers:

- **`setup.service.ts`**: ADO connection testing, configuration management, setup flow
- **`sync.service.ts`**: Azure DevOps sync orchestration (fetch → transform → upsert)
- **`agent-management.service.ts`**: Worker lifecycle and job management

**Benefits**:
- Keeps server actions thin (just validation + service calls)
- Reusable business logic across multiple actions
- Clear separation from data access layer

### Data Flow: Azure DevOps → Review

1. **Azure DevOps API**: `lib/ado/ado-client.ts` fetches work items using WIQL queries and batch APIs
2. **Sync Service**: `lib/services/sync.service.ts` orchestrates syncing work items to local database (upsert logic via query helpers)
3. **Feed Layer**: `lib/feed.ts` queries database for next pending candidate (uses `candidates` query helper)
4. **Review Client**: `src/app/(app)/review/ReviewClient.tsx` handles UI state, keyboard bindings, and vote submissions
5. **Server Actions**: `src/app/(app)/review/actions.ts` uses `authAction` to validate and persist votes
6. **Vote Queries**: Persists vote records and updates candidate status via Supabase client
7. **Database**: Supabase PostgreSQL stores candidates, votes (auth.users for authentication), and ADO configuration

### Security

- **PAT Token Encryption**: Azure DevOps tokens encrypted with AES-256-GCM before storage (`lib/crypto/encryption.ts`)
- **Authentication**: Supabase Auth handles password hashing and session management
- **Environment Variables**: Encryption key (`ENCRYPTION_KEY`), Supabase keys, and database URL required
- **Role-Based Access**: Admin-only actions use `adminAction` client for automatic role verification
- **Row Level Security**: Supabase RLS policies enforce data access rules at database level
- **Session Security**: Supabase manages secure HTTP-only cookies

### Core Data Models

The database schema is defined in `supabase/migrations/`:

#### Multi-Tenant Tables

- **workspaces**: Top-level tenant isolation boundary
  - `id` (uuid), `name`, `slug` (unique URL-friendly identifier)
  - `ado_organization`, `ado_project`, `encrypted_pat_token` (ADO config per workspace - note: `ado_organization` refers to Azure DevOps organization, not our app's workspace concept)
  - `clarity_*` fields for AI scoring configuration
  - `created_by` (references auth.users), `created_at`

- **workspace_members**: User membership in workspaces
  - `workspace_id` (references workspaces), `user_id` (references auth.users)
  - `role` (OWNER/ADMIN/MEMBER enum)
  - `created_at` (join date)
  - Unique constraint on `(workspace_id, user_id)`

- **workspace_invitations**: Token-based invitation system
  - `id` (uuid), `workspace_id`, `email`, `role`, `token` (32-byte hex)
  - `status` (PENDING/ACCEPTED/EXPIRED), `invited_by` (references auth.users)
  - `expires_at` (7 days), `accepted_at`, `accepted_by`
  - `created_at`

#### Core Application Tables

- **auth.users** (Supabase managed): Authentication with `email`, `user_metadata` containing `{role, name, username, current_workspace_id}`
- **candidates**: Work item with `title`, `description`, `acceptance_criteria`, `field` (which field is being reviewed), `status` (PENDING/ACCEPTED/NEEDS_REVISION), `clarity_score`, `is_suggestion`, `ado_work_item_id` (link to ADO), and **`workspace_id`** (foreign key to workspaces)
- **votes**: Records user decisions with `resolution` (YES/NO), `candidate_id` foreign key, `reviewer_id` (references auth.users), and **`workspace_id`**
- **agents**: Background worker registration and health tracking
- **background_jobs**: Job queue for async processing with **`workspace_id`** for workspace-specific jobs
- **sync_runs**: History of ADO sync operations per **`workspace_id`**
- **point_events**: Gamification points tracking per user per **`workspace_id`**
- **review_actions**: Immutable audit trail of all reviews with **`workspace_id`**

**Enums** (PostgreSQL types):
- **field_type**: TITLE, DESCRIPTION, ACCEPTANCE_CRITERIA
- **candidate_status**: PENDING, ACCEPTED, NEEDS_REVISION
- **vote_resolution**: YES, NO
- **user_role**: USER, ADMIN
- **workspace_role**: MEMBER, ADMIN, OWNER
- **invitation_status**: PENDING, ACCEPTED, EXPIRED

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

TypeScript types are defined in multiple locations:

- **`src/lib/db/database.types.ts`**: Supabase-generated types for all database tables
- **`src/lib/types.ts`**: Application-specific types and interfaces
- Base types use string literals for enums (compatible with Supabase)
- `ReviewCandidate` extends `Candidate` with `activeFieldValue` (the currently reviewed field's text)
- `VotePayload` and `VoteResponse` define server action contracts

### Component Structure

```
src/app/
├── (auth)/                    # Unauthenticated routes
│   ├── layout.tsx             # Minimal layout for auth pages
│   ├── login/
│   │   └── page.tsx           # Login page with email/password form
│   └── register/
│       ├── page.tsx           # Registration page (first admin account)
│       └── actions.ts         # Server Actions: register (publicAction)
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
└── page.tsx                   # Root redirect (handles initial routing based on auth state)

src/components/
├── TopBar.tsx        # Branding header
├── FieldPill.tsx     # Field type indicator chip
├── FieldSection.tsx  # Displays active field with markdown rendering
├── ContextPanel.tsx  # Shows work item metadata (sprint, owner, etc.)
├── VoteControls.tsx  # Yes/No buttons with keyboard shortcuts display
└── ui/               # shadcn/ui primitives

src/lib/
├── actions.ts                      # Safe action clients: publicAction, authAction, adminAction
├── supabase/
│   └── server.ts                   # Supabase client creators (server, admin)
├── auth/
│   └── guards.ts                   # Auth guards: requireAuth, requireAdmin
├── db/
│   ├── supabase.ts                 # Supabase client helpers
│   ├── database.types.ts           # TypeScript types for database tables
│   └── queries/                    # Query helpers (replaces repositories)
│       ├── candidates.ts           # Candidate queries
│       ├── votes.ts                # Vote queries
│       ├── users.ts                # User queries (auth.users)
│       ├── settings.ts             # ADO configuration queries
│       ├── agents.ts               # Agent queries
│       ├── background-jobs.ts      # Background job queries
│       ├── point-events.ts         # Gamification queries
│       ├── review-actions.ts       # Review action queries
│       └── consensus.ts            # Consensus queries
├── types.ts                        # Shared TypeScript types and interfaces
├── a11y.ts                         # Keyboard binding registration helpers
├── format.ts                       # Markdown/text formatting utilities
└── validations/
    └── review.ts                   # Zod schemas for review actions

src/proxy.ts          # Next.js proxy middleware: session refresh, auth guard, role-based redirects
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

1. **Database required**: No mock fallback - application requires Supabase PostgreSQL connection via `DATABASE_URL`
2. **Server Actions use next-safe-action**: All actions in `actions.ts` files use `publicAction`, `authAction`, or `adminAction` clients
3. **Server Actions require 'use server'**: All actions in `actions.ts` files must use this directive at the top
4. **Client components require 'use client'**: `ReviewClient.tsx`, `SettingsClient.tsx` need this directive
5. **Query Helpers pattern**: All database access goes through query helper modules in `src/lib/db/queries/`, never direct Supabase calls in actions/components
6. **Service layer**: Business logic lives in services, keeping server actions thin (validation → service call → return)
7. **Authentication**: Supabase Auth with JWT sessions, managed password hashing, role-based access control via `user_metadata`
8. **Proxy-based protection**: `src/proxy.ts` handles all route guards - NEVER manually check roles in route handlers or API routes
9. **Route naming**: `/settings/*` for admin UI, `/api/admin/*` for REST API - both protected by middleware role checks
10. **Route groups**: Use `(auth)` and `(app)` to organize pages by authentication state
11. **Markdown rendering**: Use `react-markdown` with `remark-gfm` for descriptions and acceptance criteria
12. **Motion and transitions**: Use React's `useTransition` for pending states during server actions
13. **Azure DevOps API**: Always use Basic auth with Base64-encoded PAT token, handle rate limiting and pagination
14. **Encryption**: PAT tokens encrypted with AES-256-GCM before storage, encryption key required in environment
15. **Sync strategy**: Manual sync only (no automatic background jobs in MVP)
16. **HTML stripping**: ADO fields come as HTML - use `stripHtml()` utility in ado-client.ts
17. **Upsert logic**: Sync updates existing candidates by `adoWorkItemId`, creates new ones if not found
18. **Error handling**: Throw errors in safe actions (they're automatically caught and returned as action errors)
19. **Type safety**: All actions fully typed with Zod schemas, no manual validation or type assertions needed
20. **Multi-tenant architecture**: All resources are workspace-scoped - query helpers ALWAYS accept `workspaceId` parameter
21. **Workspace context**: Automatically injected into `authAction` and `adminAction` via `ctx.workspaceId` - never manually fetch
22. **Data isolation**: All query helpers filter by `workspace_id` - RLS policies enforce workspace boundaries
23. **Service pattern**: Services accept `workspaceId` as first parameter and pass through to query helpers
24. **Background jobs**: Jobs are workspace-specific but workers are global - job handlers fetch workspace context from related records
25. **Permission checks**: Layered checks (middleware → action client → business logic) with comprehensive safety rules
26. **Invitation system**: Token-based with 7-day expiry, email matching validation, and single-use acceptance
27. **Workspace switching**: Updates context cookie via `setCurrentWorkspaceId()`, then calls `router.refresh()` to reload

## Agent Management System

**adno** includes a production-grade agent management system for background job processing with multiple worker types.

### Architecture

The system follows a **multi-process architecture** with three separate services:

1. **Web Application** (Next.js) - User interface, admin controls, job enqueuing
2. **Worker Processes** (Node.js) - Background job processors that poll the database
3. **PostgreSQL Database** - Job queue and agent registry

### Agent Types

Workers are organized by **logical agent type**, not by container or process. Each agent type handles specific job categories:

- **SUGGESTION** - Generates AI-powered suggestions for candidates with low clarity scores
- **FETCHER** - Synchronizes work items from Azure DevOps in the background
- **APPLY** - Applies approved suggestions back to Azure DevOps

### Worker Configuration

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

### Multi-Worker Deployment

The `docker-compose.yml` includes three worker services by default:

- **worker-suggestion**: Handles `SUGGESTION` jobs (concurrency: 3)
- **worker-fetcher**: Handles `FETCHER` jobs (concurrency: 1, longer timeout)
- **worker-apply**: Handles `APPLY` jobs (concurrency: 1)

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

1. **Registration** - Worker registers on startup with type and metadata via agent queries
2. **Heartbeat** - Worker sends heartbeat every 30 seconds to update last_seen timestamp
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
  "workerId": "worker-suggestion-1",
  "agentType": "SUGGESTION",
  "workerTypes": ["SUGGESTION"],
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

- **Query Helpers**:
  - `src/lib/db/queries/agents.ts` - Agent CRUD, heartbeat, stats
  - `src/lib/db/queries/background-jobs.ts` - Job queue operations
- **Services**:
  - `src/shared/services/agent-management.service.ts` - Admin operations (enable, disable, trigger, retry)
  - `src/shared/jobs/ado-sync.service.ts` - Fetcher job handler
  - `src/shared/jobs/suggestion.service.ts` - Suggestion job handler
  - `src/shared/jobs/consensus.service.ts` - Apply job handler
- **Worker**:
  - `src/worker/job-worker.ts` - Main worker loop, handler registry, health check server
  - `src/worker/rate-limiter.ts` - OpenAI token bucket rate limiter
- **Admin UI**:
  - `src/web/app/(app)/settings/agents/page.tsx` - Agents dashboard (server component)
  - `src/web/app/(app)/settings/agents/AgentsTab.tsx` - Interactive controls (client component)
  - `src/web/app/(app)/settings/actions.ts` - Server actions for agent management

### Adding New Agent Types

To add a new agent type:

1. **Extend enums** in Supabase migration:
   ```sql
   ALTER TYPE agent_type ADD VALUE 'MY_NEW_TYPE';
   ALTER TYPE background_job_type ADD VALUE 'MY_NEW_TYPE';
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
     ['SUGGESTION', createSuggestionHandler()],
     ['FETCHER', createAdoSyncHandler()],
     ['APPLY', createConsensusHandler()],
     ['MY_NEW_TYPE', createMyNewHandler()],  // Add here
   ])
   ```

4. **Update admin UI** to support the new type in:
   - Server action schemas (`src/web/app/(app)/settings/actions.ts`)
   - AgentsTab component for display formatting

5. **Apply migration**: Apply the SQL migration to your Supabase database

6. **Deploy worker** with `WORKER_TYPES=MY_NEW_TYPE`

## Adding New Components

When adding shadcn/ui components, the `components.json` configuration ensures they install to the correct locations with proper aliases and styling.

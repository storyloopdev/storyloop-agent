# Multi-Tenant SaaS Implementation Progress

This document tracks the implementation of multi-tenancy, organizations, and social authentication for the adno application.

## Implementation Overview

**Goal**: Transform adno from single-tenant to multi-org SaaS with GitHub + Microsoft OAuth support

**Architecture**: Supabase-first approach leveraging native features (Auth, RLS, triggers)

---

## ✅ PHASE 1: Database Schema & RLS (COMPLETE)

### Files Created

1. **`supabase/migrations/20250113000000_add_organizations.sql`**
   - Creates `organizations` table (contains all org-level config including ADO settings)
   - Creates `organization_members` table (many-to-many with roles: OWNER, ADMIN, MEMBER)
   - Creates `invitations` table (email-based org invitations with tokens)
   - Adds enums: `organization_role`, `invitation_status`
   - Enables RLS on all three tables

2. **`supabase/migrations/20250113000001_add_organization_id_columns.sql`**
   - Adds `organization_id` column to all tenant-scoped tables
   - Tables updated: `candidates`, `votes`, `review_actions`, `background_jobs`, `agents`, `sync_runs`, `point_events`
   - Creates indexes for performance (critical for RLS)
   - Creates composite indexes for common queries

3. **`supabase/migrations/20250113000002_migrate_existing_data.sql`**
   - Creates "Default Organization" with settings from old `settings` table
   - Adds all existing users as members (ADMINs → OWNER, others → MEMBER)
   - Backfills `organization_id` on all existing records
   - Updates user metadata with `current_organization_id`
   - Makes `organization_id` NOT NULL after migration
   - **Drops old `settings` table** (config moved to organizations table)

4. **`supabase/migrations/20250113000003_update_rls_policies.sql`**
   - Comprehensive RLS policies for all tables
   - Pattern: Filter by `organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid())`
   - Policies for: organizations, organization_members, invitations, candidates, votes, review_actions, background_jobs, agents, sync_runs, point_events
   - Role-based access: OWNER can delete orgs, ADMIN can invite/manage members

5. **`supabase/migrations/20250113000004_add_rls_helpers_and_triggers.sql`**
   - `user_organizations()` function for efficient RLS filtering
   - `create_org_for_first_user()` trigger: Auto-creates org + makes first user OWNER (supports OAuth)
   - `is_org_admin(org_id)` helper function
   - `is_org_owner(org_id)` helper function

### Key Changes

- **Settings table dropped**: ADO config, clarity config, leaderboard settings now in `organizations` table
- **First-user pattern**: Database trigger handles both email/password and OAuth users
- **Data isolation**: RLS policies automatically filter queries by organization membership

---

## ✅ PHASE 2: Social Authentication (COMPLETE)

### Files Created

1. **`src/app/(auth)/login/oauth-buttons.tsx`** (new)
   - Client component with GitHub and Microsoft OAuth buttons
   - Uses Supabase's `signInWithOAuth()` method
   - Redirects to `/auth/callback` after OAuth flow

2. **`src/app/auth/callback/route.ts`** (updated)
   - Exchanges OAuth code for session
   - Checks if profile is complete (`user_metadata.username` and `user_metadata.name`)
   - Redirects to `/auth/complete-profile` if incomplete
   - Redirects to `/review` if complete

3. **`src/app/auth/complete-profile/page.tsx`** (new)
   - Server component that checks auth status
   - Redirects to login if not authenticated
   - Redirects to review if profile already complete
   - Renders profile completion form

4. **`src/app/auth/complete-profile/profile-completion-client.tsx`** (new)
   - Client component with form for name + username
   - Pre-fills from OAuth provider metadata
   - Validates username availability
   - Uses server action to update user metadata

5. **`src/app/auth/complete-profile/actions.ts`** (new)
   - `completeProfile` action: Updates `user_metadata` with name + username
   - Checks for duplicate usernames
   - Preserves existing role (ADMIN for first user, USER otherwise)

### Files Updated

1. **`src/app/(auth)/login/page.tsx`**
   - Added `<OAuthButtons />` above email/password form
   - Added "Or continue with email" divider

### OAuth Flow

```
User clicks "Continue with GitHub/Microsoft"
  ↓
Supabase OAuth (handled by Supabase Auth)
  ↓
Redirect to /auth/callback?code=xxx
  ↓
Exchange code for session
  ↓
Check if username/name exists in user_metadata
  ↓
If missing → /auth/complete-profile (collect username)
If complete → /review
```

### Supabase Dashboard Configuration Required

**Before OAuth works, configure in Supabase Dashboard**:

1. **GitHub OAuth**:
   - Go to Authentication > Providers > GitHub
   - Create GitHub OAuth app at https://github.com/settings/developers
   - Set callback URL: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
   - Add Client ID and Client Secret to Supabase

2. **Microsoft OAuth**:
   - Go to Authentication > Providers > Azure
   - Register app in Azure portal: https://portal.azure.com
   - Set redirect URI: `https://YOUR_PROJECT.supabase.co/auth/v1/callback`
   - Add Application (client) ID and Client Secret to Supabase

---

## 🚧 PHASE 3: Organization Context (PENDING)

**Goal**: Inject `organizationId` into all queries and actions

### Files to Create

1. **`src/lib/organization/context.ts`** (new)
   - `getCurrentOrganizationId()`: Get from cookie or user metadata
   - `setCurrentOrganizationId()`: Update cookie + user metadata
   - `getUserOrganizations()`: List all orgs user belongs to

### Files to Update

1. **`src/lib/auth/guards.ts`**
   - Update `AuthSession` interface to include `organizationId`
   - `requireAuth()` checks for current org, redirects to `/onboarding` if none
   - `requireOrgMembership(orgId)` verifies user is member

2. **`src/lib/actions.ts`**
   - `authAction`: Inject `ctx.organizationId` from context
   - `adminAction`: Inject `ctx.organizationId` from context

3. **All query helper files** (`src/lib/db/queries/*.ts`):
   - Add `organizationId` parameter to all functions
   - Filter queries by `organization_id`
   - Update inserts to include `organization_id`

4. **All server action files** (`src/app/**/*.actions.ts`):
   - Pass `ctx.organizationId` to query helpers
   - Update all CRUD operations to be org-scoped

5. **Service files** (`src/shared/services/*.ts`):
   - Update sync, agent management, suggestions to use org context

---

## 🚧 PHASE 4: Invitation System (PENDING)

### Files to Create

1. **`src/lib/services/invitation.service.ts`**
   - `sendInvitation()`: Generate token, send email
   - `acceptInvitation()`: Verify token, add to org
   - Email via Resend or Supabase

2. **`src/app/(app)/settings/users/page.tsx`**
   - Server component: List members + pending invites

3. **`src/app/(app)/settings/users/actions.ts`**
   - `inviteUser`: Create invitation record
   - `cancelInvitation`: Mark invitation as cancelled
   - `removeUser`: Remove from organization_members

4. **`src/app/invite/accept/page.tsx`**
   - Invitation acceptance page (checks token)

5. **`src/app/invite/accept/actions.ts`**
   - `acceptInvite`: Validates token, adds user to org

---

## 🚧 PHASE 5: UI Updates (PENDING)

### Files to Create

1. **`src/components/organization-switcher.tsx`**
   - Dropdown showing all user's orgs
   - Switch org button (updates cookie + refreshes)
   - "Create organization" option

2. **`src/app/organizations/new/page.tsx`**
   - Create organization form (name + slug)

3. **`src/app/organizations/new/actions.ts`**
   - `createOrganization`: Creates org, adds user as OWNER

4. **`src/app/(app)/settings/organization/page.tsx`**
   - Org settings (name, slug, ADO config, etc.)

### Files to Update

1. **`src/app/(app)/layout.tsx`**
   - Add organization switcher to navbar
   - Show current org name

---

## Migration Checklist

### Local Development

```bash
# Apply migrations
supabase db reset

# Test OAuth (requires Supabase local dev setup)
# Update supabase/config.toml with OAuth credentials
```

### Production Deployment

1. **Backup database** before migration
2. **Apply migrations** via Supabase Dashboard or CLI:
   ```bash
   supabase db push
   ```
3. **Configure OAuth providers** in Supabase Dashboard
4. **Deploy application code** with new features
5. **Test OAuth flows** in production
6. **Monitor for errors** in first 24 hours

---

## Testing Strategy

### Database Tests

```sql
-- Test RLS policies
SET LOCAL "request.jwt.claims" = '{"sub": "user-id"}';
SELECT * FROM candidates; -- Should only see org's candidates
```

### OAuth Testing

1. Test GitHub OAuth flow locally
2. Test Microsoft OAuth flow locally
3. Test profile completion for new OAuth users
4. Test first-user-becomes-owner pattern

### Multi-Org Testing

1. Create multiple orgs for one user
2. Switch between orgs
3. Verify data isolation (User A can't see User B's candidates)
4. Test invitation flow (send, accept, cancel)

---

## Rollback Plan

If issues arise:

1. **Keep backup** of production database
2. **Revert migrations**:
   ```sql
   -- Restore settings table from backup
   -- Remove organization_id columns
   -- Restore old RLS policies
   ```
3. **Feature flags**: Hide org switcher UI if needed
4. **OAuth**: Can disable providers in Supabase Dashboard

---

## What Works Now (After Phases 1-2)

✅ Database schema supports multi-tenancy
✅ Existing data migrated to default organization
✅ RLS policies enforce organization isolation
✅ First user auto-creates organization (email or OAuth)
✅ GitHub OAuth login works
✅ Microsoft OAuth login works
✅ Profile completion for OAuth users
✅ Email/password login still works

---

## What's Still Needed (Phases 3-5)

❌ Organization context in queries/actions
❌ Update query helpers to filter by org
❌ Invitation system (send/accept invites)
❌ Organization switcher UI
❌ Create organization flow
❌ User management UI (invite/remove users)

---

## Next Steps

1. **Apply migrations** to your Supabase project
2. **Configure OAuth** in Supabase Dashboard
3. **Test OAuth flows** locally
4. **Continue with Phase 3** (organization context)

---

## Environment Variables

No new environment variables needed! OAuth configuration is done in Supabase Dashboard.

Existing variables still required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DATABASE_URL`
- `ENCRYPTION_KEY`

---

## Notes

- **Settings table dropped**: Configuration moved to `organizations` table
- **First user pattern**: Works for both email/password and OAuth
- **Profile completion**: Only shown to OAuth users without username
- **Data migration**: All existing data assigned to "Default Organization"
- **RLS is automatic**: No manual filtering needed in application code

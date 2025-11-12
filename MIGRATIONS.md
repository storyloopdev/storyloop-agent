# Database Migrations

This document explains how to run database migrations for adno.

## Quick Start

Run migrations with a single command:

```bash
npm run db:reset
```

This resets your local database and applies all migrations in order.

## What Gets Created

The multi-tenant migrations create:

- `organizations` - Stores organization/workspace data with ADO and clarity configuration
- `organization_members` - Links users to organizations with roles (OWNER/ADMIN/MEMBER)
- `invitations` - Manages pending organization invites with token-based acceptance
- Plus updates to existing tables (adds `organization_id` columns and RLS policies)

## Available Commands

```bash
# Reset database and run ALL migrations (recommended for local dev)
npm run db:reset

# Apply only new migrations (doesn't reset existing data)
npm run db:migrate
```

## Migration Files

All migrations are in `supabase/migrations/` and run automatically in timestamp order:

1. `20250113000000_add_organizations.sql` - Creates base tables and enums
2. `20250113000001_add_organization_id_columns.sql` - Adds organization_id to existing tables
3. `20250113000002_migrate_existing_data.sql` - Migrates existing data to multi-tenant structure
4. `20250113000003_update_rls_policies.sql` - Implements Row Level Security policies
5. `20250113000004_add_rls_helpers_and_triggers.sql` - Adds helper functions for RLS

## After Running Migrations

Once migrations complete:

1. Start your dev server: `npm run dev`
2. Test OAuth flow at http://localhost:3000
3. Click "Continue with GitHub" (or Microsoft)
4. Complete your profile (name, username)
5. You should be auto-assigned to an organization and redirected to `/review`

## OAuth Flow (Post-Migration)

1. User clicks OAuth button → Redirects to GitHub/Microsoft
2. User authorizes → Redirected to `/auth/callback?code=...`
3. Callback handler:
   - Exchanges code for session
   - Checks if user has username/name in metadata
   - Checks if user belongs to an organization
   - If missing either → redirects to `/auth/complete-profile`
4. Profile completion:
   - User enters name/username
   - System auto-assigns to first organization (or creates one)
   - Sets current organization cookie
5. Success → User redirected to `/review`

## Troubleshooting

### "Table not found" errors

**Symptom:** HTTP 500 errors mentioning `organization_members` or `organizations`

**Solution:** Run `npm run db:reset`

### "Command not found: supabase"

**Symptom:** npm script fails with supabase command not found

**Solution:**
1. Install dependencies: `npm install`
2. The Supabase CLI is in devDependencies and should work via npm scripts

### OAuth redirect loop

**Symptom:** Infinite redirects between `/login` and `/review`

**Solution:**
1. Clear browser cookies for localhost:3000
2. Run migrations if not already done: `npm run db:reset`
3. Check browser console and server logs for errors

### Verify migrations succeeded

Check that tables exist:

```sql
SELECT tablename FROM pg_tables WHERE schemaname = 'public';
```

You should see `organizations`, `organization_members`, `invitations` in the output.

## Production Migrations

For production databases:

1. **Review migrations carefully** - Check each file in `supabase/migrations/` before applying
2. **Use Supabase Dashboard** - Navigate to SQL Editor and run migrations manually
3. **OR use Supabase CLI** - `supabase db push` (pushes local migrations to remote project)

Never run `db:reset` on production - it drops all data.

## Next Steps

After migrations are complete:

1. ✅ Test user registration flow
2. ✅ Test organization assignment
3. ✅ Verify `/review` page loads
4. 🔲 Configure Azure DevOps sync at `/settings/ado`
5. 🔲 Invite team members at `/settings/organization`
6. 🔲 Set up clarity configuration (if using AI suggestions)

# Migration Consolidation & Naming Consistency - Summary

## What Was Done

### 1. Created Consolidated Migration
**File**: `supabase/migrations/00000000000001_consolidated_schema.sql`

This single migration establishes the complete, clean schema with consistent naming:
- ✅ `'SUGGESTION'` (not `'CLARITY_SUGGESTION'`)
- ✅ `'FETCHER'` (not `'ADO_SYNC'`)
- ✅ `'APPLY'` (not `'CONSENSUS_EVALUATION'`)
- ✅ `'SUGGESTION_VOTE'` (not `'CLARITY_VOTE'`)
- ✅ `max_fetcher_requests_per_hour` (not `max_ado_syncs_per_hour`)
- ✅ `max_suggestion_requests_per_hour` (not `max_clarity_requests_per_hour`)
- ✅ All column names use `suggestion_*` prefix

### 2. Updated TypeScript Code
All source code updated to match the new naming:
- ✅ `src/app/api/agent/config/route.ts`
- ✅ `src/lib/db/queries/agent-configs.ts`
- ✅ `src/lib/db/types/agent.types.ts`
- ✅ `../adno-agent/src/api/BackendApiClient.ts`
- ✅ `../adno-agent/src/runtime/TaskExecutor.ts`
- ✅ `../adno-agent/src/tasks/SuggestionHandler.ts`
- ✅ `../adno-agent/README.md`

### 3. Remaining Legitimate References
Only 3 legitimate "clarity" references remain:
1. **README.md** - Problem description: "Backlogs drift from clarity"
2. **src/shared/suggestion/rules.ts** - Industry standard: "INCOSE - Clarity & ambiguity"
3. **src/shared/suggestion/prompt.ts** - AI prompt: "evaluating the clarity and readiness"
4. **20251126000000_rename_clarity_to_suggestion.sql** - No-op migration (kept for history)

## What You Need To Do

### Step 1: Backup Current Database (CRITICAL!)
```bash
# Export current schema and data
npx supabase db dump > backup-$(date +%Y%m%d-%H%M%S).sql
```

### Step 2: Reset Database
```bash
# Drop all existing migrations
cd supabase
# Delete the old base schema
rm migrations/00000000000000_workspace_schema.sql

# Keep only the new consolidated migration
# migrations/00000000000001_consolidated_schema.sql

# Apply the new clean schema
npx supabase db reset
```

### Step 3: Regenerate TypeScript Types
```bash
# Generate fresh database.types.ts from the new schema
npx supabase gen types typescript --local > src/lib/db/database.types.ts
```

### Step 4: Verify Everything Works
```bash
# Check TypeScript compilation
npx tsc --noEmit

# Run tests
npm test

# Start dev server
npm run dev
```

### Step 5: Clean Up Old Migrations (Optional)
You can delete these old migration files once the new schema is working:
- `20251119000000_agent_architecture.sql`
- `20251120000000_minimal_candidate_storage.sql`
- `20251121000000_agent_version_tracking.sql`
- `20251125000000_worker_settings.sql`
- `20251126000000_rename_clarity_to_suggestion.sql`

Or keep them for historical reference.

## Database Schema Changes Summary

### Enum Values
| Old Value | New Value |
|-----------|-----------|
| `CLARITY_SUGGESTION` | `SUGGESTION` |
| `ADO_SYNC` | `FETCHER` |
| `CONSENSUS_EVALUATION` | `APPLY` |
| `CLARITY_VOTE` | `SUGGESTION_VOTE` |

### Column Names
| Old Column | New Column |
|------------|------------|
| `max_ado_syncs_per_hour` | `max_fetcher_requests_per_hour` |
| `max_clarity_requests_per_hour` | `max_suggestion_requests_per_hour` |
| `clarity_score` | `suggestion_score` |
| `clarity_report` | `suggestion_report` |
| `clarity_hash` | `suggestion_hash` |
| `clarity_*` (all) | `suggestion_*` |

## Verification Checklist

- [x] Consolidated migration created
- [x] TypeScript code updated (main repo)
- [x] TypeScript code updated (adno-agent repo)
- [x] TypeScript compilation passes
- [ ] Database reset with new schema
- [ ] Types regenerated
- [ ] Tests passing
- [ ] Dev server working
- [ ] Agent connecting successfully

## Notes

- **No backwards compatibility**: This is a clean break. Old databases will need to be migrated.
- **Agent will need redeployment**: The agent code has been updated to use new enum values.
- **API endpoints unchanged**: The API structure remains the same, only internal naming changed.

## If Something Goes Wrong

1. **Restore from backup**:
   ```bash
   psql $DATABASE_URL < backup-YYYYMMDD-HHMMSS.sql
   ```

2. **Revert code changes**:
   ```bash
   git reset --hard HEAD~1
   ```

3. **Contact**: Check GitHub issues or ask for help

---

Generated: $(date)
Consistent naming: ✅ Complete
Ready for deployment: ⚠️ Awaiting database reset

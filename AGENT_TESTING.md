# Agent Metadata-Only Sync Testing Guide

## Overview

This document provides instructions for testing the new metadata-only sync approach where:
- Agents sync only metadata (IDs, dates, context) from Azure DevOps
- Web app fetches work item content on-demand when users open the review page
- Database stores minimal data, reducing storage by ~80%

## Architecture Changes

### Before (Full Content Sync)
```
Agent → Fetch full work items → Store title/description/AC in database
Review page → Read from database → Display cached content
```

### After (Metadata-Only Sync)
```
Agent → Fetch metadata only → Store IDs and timestamps in database
Review page → Fetch content from ADO on-demand → Display fresh content
```

## Testing Steps

### 1. Apply Database Migration

Run the migration to make text fields nullable and add tracking fields:

```bash
# Apply migration
npx supabase db push

# Or if using direct SQL
psql $DATABASE_URL < supabase/migrations/20251120000000_minimal_candidate_storage.sql
```

Verify the migration:
- `title`, `description`, `acceptance_criteria` columns are now nullable
- New columns exist: `ado_changed_date`, `ado_created_date`
- New indexes created for efficient sync queries

### 2. Deploy Updated Agent

Build and deploy the updated agent with metadata-only sync:

```bash
cd agent
npm run build
npm run start
```

The agent will now:
- Fetch only metadata fields from ADO (no title/description/AC)
- Send only IDs, dates, and context to backend
- Create 3 candidates per work item (one for each field type)

### 3. Test ADO Sync

Trigger a manual sync from the admin UI:

1. Navigate to `/settings/agents`
2. Click "Trigger Sync" button
3. Monitor agent logs for sync activity

Expected agent logs:
```
[AdoSyncHandler] Fetched 25 work items from ADO
[AdoSyncHandler] Transformed 25 candidates (metadata only)
[AdoSyncHandler] ADO sync completed { imported: 75, updated: 0, skipped: 0 }
```

### 4. Verify Database State

Check that candidates are created with NULL text fields:

```sql
-- Check recent candidates
SELECT
  id,
  ado_work_item_id,
  field,
  title IS NULL as title_is_null,
  description IS NULL as desc_is_null,
  acceptance_criteria IS NULL as ac_is_null,
  ado_changed_date,
  context
FROM candidates
WHERE kind = 'ADO_WORK_ITEM'
  AND created_at > NOW() - INTERVAL '1 hour'
LIMIT 10;
```

Expected result:
- `title_is_null`, `desc_is_null`, `ac_is_null` should all be `true`
- `ado_changed_date` should be populated
- `context` should contain metadata (work item type, state, etc.)

### 5. Test Review Page

Open the review page and monitor network/console:

1. Navigate to `/review`
2. Open browser DevTools Network tab
3. Look for ADO API calls

Expected behavior:
- Page loads candidate metadata from database (fast)
- Triggers fetch to ADO API for work item content
- Displays content after ADO response (200-500ms delay)

Browser console should show:
```
[Feed] Fetching work item 12345 from Azure DevOps...
[Feed] Work item fetched in 245ms
```

### 6. Test Performance

Compare performance metrics:

#### Database Storage
```sql
-- Before (full content)
SELECT
  pg_size_pretty(pg_total_relation_size('candidates')) as table_size,
  COUNT(*) as total_rows,
  pg_size_pretty(AVG(pg_column_size(title || description || acceptance_criteria))) as avg_content_size
FROM candidates;

-- After (metadata only)
SELECT
  pg_size_pretty(pg_total_relation_size('candidates')) as table_size,
  COUNT(*) as total_rows,
  COUNT(*) FILTER (WHERE title IS NULL) as null_content_rows
FROM candidates;
```

Expected: 70-80% reduction in table size

#### Page Load Time
```javascript
// Measure in browser console
performance.mark('review-start');
// ... page loads ...
performance.mark('review-end');
performance.measure('review-load', 'review-start', 'review-end');
console.log(performance.getEntriesByName('review-load')[0].duration);
```

Expected: 200-500ms for ADO fetch (acceptable for on-demand)

### 7. Test Edge Cases

#### A. Agent Offline
1. Stop the agent
2. Open review page
3. Should still work (fetches directly from ADO using web app's PAT token)

#### B. ADO API Slow
1. Use browser DevTools to throttle network
2. Open review page
3. Should show loading state, then content when ready

#### C. Work Item Updated in ADO
1. Update a work item title in Azure DevOps
2. Open review page for that item
3. Should show the new title immediately (no cache staleness)

#### D. AI Suggestions
1. Create an AI suggestion (vote NO on an item)
2. Verify AI suggestions still store full content in database
3. Review page should load AI suggestions without ADO fetch

### 8. Monitor ADO API Usage

Check ADO API rate limits aren't being exceeded:

```bash
# Monitor agent logs for rate limit warnings
docker logs agent-container | grep -i "rate"

# Check API usage in Azure DevOps
# Navigate to: Organization Settings → Usage → REST API
```

Expected: Minimal increase in API calls (only during active reviews)

## Rollback Plan

If issues are encountered, rollback is straightforward:

1. **Revert agent code**: Deploy previous agent version
2. **Keep database changes**: Migration is backward compatible
3. **Old candidates continue working**: Existing data with full content still works

## Success Criteria

✅ **Agent syncs metadata only** (no text content in sync payload)
✅ **Database stores NULL text fields** for ADO_WORK_ITEM candidates
✅ **Review page fetches fresh content** from ADO on-demand
✅ **Page load time < 500ms** with ADO fetch
✅ **Database size reduced by 70-80%**
✅ **No increase in ADO API rate limit issues**

## Troubleshooting

### Issue: Review page shows empty content
**Cause**: ADO fetch failed
**Solution**: Check browser console for errors, verify PAT token is valid

### Issue: Sync creates duplicate candidates
**Cause**: Missing unique constraint on (workspace_id, ado_work_item_id, field)
**Solution**: Check migration applied correctly, verify constraint exists

### Issue: ADO API rate limits hit
**Cause**: Too many concurrent users reviewing
**Solution**: Implement caching layer (1-hour TTL) for frequently accessed items

### Issue: Agent sync takes longer
**Cause**: Creating 3 candidates per work item instead of 1
**Solution**: This is expected, but sync is now lighter (no content processing)

## Next Steps

After successful testing:

1. **Deploy to production** with gradual rollout
2. **Monitor metrics** for 1 week
3. **Optional: Add caching layer** if ADO latency is an issue
4. **Optional: Clear old content** from existing candidates to save space
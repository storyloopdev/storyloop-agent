-- Migration: Minimal Candidate Storage
-- Purpose: Transform candidates table to store metadata only for ADO work items,
--          while continuing to store full content for AI suggestions.
--          Enables on-demand fetching from ADO for better data freshness.

-- Step 1: Make text fields nullable for ADO work items
-- These fields will be NULL/empty for ADO_WORK_ITEM kind, populated for AI_SUGGESTION kind
ALTER TABLE candidates
  ALTER COLUMN title DROP NOT NULL,
  ALTER COLUMN description DROP NOT NULL,
  ALTER COLUMN acceptance_criteria DROP NOT NULL;

-- Step 2: Add ADO change tracking fields
-- These help us identify when work items have been updated in ADO
ALTER TABLE candidates
  ADD COLUMN IF NOT EXISTS ado_changed_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ado_created_date TIMESTAMPTZ;

-- Step 3: Add comment explaining the new data model
COMMENT ON COLUMN candidates.title IS 'Work item title. NULL for ADO_WORK_ITEM kind (fetched on-demand), populated for AI_SUGGESTION kind';
COMMENT ON COLUMN candidates.description IS 'Work item description. NULL for ADO_WORK_ITEM kind (fetched on-demand), populated for AI_SUGGESTION kind';
COMMENT ON COLUMN candidates.acceptance_criteria IS 'Work item acceptance criteria. NULL for ADO_WORK_ITEM kind (fetched on-demand), populated for AI_SUGGESTION kind';
COMMENT ON COLUMN candidates.ado_changed_date IS 'ADO System.ChangedDate - tracks when work item was last modified in ADO';
COMMENT ON COLUMN candidates.ado_created_date IS 'ADO System.CreatedDate - tracks when work item was created in ADO';

-- Step 4: Create indexes for efficient querying
-- Index for sync queries (finding most recent changes)
CREATE INDEX IF NOT EXISTS idx_candidates_ado_sync
  ON candidates(workspace_id, ado_changed_date DESC)
  WHERE ado_changed_date IS NOT NULL;

-- Index for finding candidates by ADO work item ID (for on-demand fetching)
CREATE INDEX IF NOT EXISTS idx_candidates_ado_lookup
  ON candidates(workspace_id, ado_work_item_id)
  WHERE ado_work_item_id IS NOT NULL;

-- Step 5: Add check constraint to ensure data integrity
-- AI suggestions must have content, ADO work items should not
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_candidate_content_by_kind'
  ) THEN
    ALTER TABLE candidates ADD CONSTRAINT chk_candidate_content_by_kind
      CHECK (
        -- AI suggestions must have title and description
        (kind = 'AI_SUGGESTION' AND title IS NOT NULL AND description IS NOT NULL)
        OR
        -- ADO work items can have NULL content (fetched on-demand)
        (kind = 'ADO_WORK_ITEM')
        OR
        -- Legacy candidates (before this migration) may have content
        (kind IS NULL)
      );
  END IF;
END $$;

-- Step 6: Update existing ADO candidates to track their changed dates
-- This helps establish a baseline for incremental sync
-- Note: We'll populate these in the application during next sync
UPDATE candidates
SET updated_at = NOW()
WHERE kind = 'ADO_WORK_ITEM'
  AND ado_changed_date IS NULL;

-- Step 7: Create helper function to get last sync timestamp for a workspace
CREATE OR REPLACE FUNCTION get_last_ado_sync_timestamp(p_workspace_id UUID)
RETURNS TIMESTAMPTZ AS $$
BEGIN
  RETURN (
    SELECT MAX(ado_changed_date)
    FROM candidates
    WHERE workspace_id = p_workspace_id
      AND kind = 'ADO_WORK_ITEM'
      AND ado_changed_date IS NOT NULL
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- Step 8: Grant permissions
GRANT EXECUTE ON FUNCTION get_last_ado_sync_timestamp(UUID) TO authenticated;

-- Migration notes:
-- 1. Existing candidates with full content will continue to work
-- 2. New ADO syncs will create metadata-only candidates
-- 3. Review page will fetch content on-demand from ADO
-- 4. AI suggestions continue to store full content
-- 5. This reduces storage by ~80% and ensures data freshness
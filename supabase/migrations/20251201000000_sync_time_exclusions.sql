-- Migration: Sync-Time Exclusions
-- Adds excluded count tracking to sync_runs for sync-time exclusion evaluation
-- Exclusion rules are now stored in agent_configs.worker_settings.filter (no schema change needed)

-- Add excluded count to sync_runs for tracking how many items were excluded during sync
ALTER TABLE sync_runs
ADD COLUMN IF NOT EXISTS excluded INTEGER DEFAULT 0;

-- Add comment explaining the column
COMMENT ON COLUMN sync_runs.excluded IS 'Number of work items excluded during sync due to exclusion rules. Exclusion rules are evaluated at sync-time, preventing candidates from being created.';

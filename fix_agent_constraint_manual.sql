-- Manual fix for agent_keys unique constraint issue
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql/new

-- Drop the problematic constraint that prevents multiple disabled agents
ALTER TABLE agent_keys DROP CONSTRAINT IF EXISTS unique_active_agent_per_workspace;

-- Create a partial unique index that only applies when enabled=true
-- This allows multiple disabled agents while ensuring only one active agent
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_agent_per_workspace
ON agent_keys(workspace_id)
WHERE enabled = true;

-- Verify the fix
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE indexname = 'unique_active_agent_per_workspace';

-- Expected result: Should show the new partial index with WHERE clause

-- Fix agent_keys unique constraint to only apply when enabled=true
-- This allows multiple disabled agents per workspace while ensuring only one active agent

-- Drop the problematic constraint
ALTER TABLE agent_keys DROP CONSTRAINT IF EXISTS unique_active_agent_per_workspace;

-- Create a partial unique index that only applies when enabled=true
CREATE UNIQUE INDEX unique_active_agent_per_workspace
ON agent_keys(workspace_id)
WHERE enabled = true;

-- Add a comment explaining the constraint
COMMENT ON INDEX unique_active_agent_per_workspace IS
'Ensures only one enabled agent per workspace. Allows multiple disabled agents.';

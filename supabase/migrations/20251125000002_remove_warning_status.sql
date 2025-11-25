-- Remove 'warning' from agent_status check constraint
-- Simplifying agent status to just: not_installed, online, offline

-- First, update any existing 'warning' statuses to 'online'
UPDATE workspaces SET agent_status = 'online' WHERE agent_status = 'warning';

-- Drop and recreate the check constraint without 'warning'
ALTER TABLE workspaces DROP CONSTRAINT IF EXISTS workspaces_agent_status_check;
ALTER TABLE workspaces ADD CONSTRAINT workspaces_agent_status_check
  CHECK (agent_status IN ('not_installed', 'online', 'offline'));

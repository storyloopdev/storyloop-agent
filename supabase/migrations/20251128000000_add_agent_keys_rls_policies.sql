-- Add missing RLS policies for agent_keys table
-- These were inadvertently omitted from the consolidated schema

-- Workspace admins can read their workspace's agent keys
CREATE POLICY "Workspace admins can read agent keys"
  ON agent_keys FOR SELECT
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Workspace admins can create agent keys
CREATE POLICY "Workspace admins can create agent keys"
  ON agent_keys FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_admin(workspace_id));

-- Workspace admins can update agent keys (enable/disable)
CREATE POLICY "Workspace admins can update agent keys"
  ON agent_keys FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Workspace admins can delete agent keys
CREATE POLICY "Workspace admins can delete agent keys"
  ON agent_keys FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

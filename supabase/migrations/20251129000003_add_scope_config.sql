-- Add scope (area path) configuration to workspaces
-- This allows workspaces to filter work items by Azure DevOps Area Path

ALTER TABLE workspaces
ADD COLUMN ado_scope_path TEXT DEFAULT NULL;

COMMENT ON COLUMN workspaces.ado_scope_path IS
  'Azure DevOps Area Path for workspace scope. Uses UNDER semantics in WIQL queries to include all child paths.';

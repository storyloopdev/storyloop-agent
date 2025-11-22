-- Migration: Worker-Specific Configuration
-- Purpose: Separate global workspace settings from worker-type-specific settings
--          for cleaner, more maintainable configuration management

-- ===================================================================
-- CREATE WORKER_CONFIGS TABLE
-- ===================================================================

-- Worker-specific configuration table (one row per workspace per worker type)
CREATE TABLE IF NOT EXISTS worker_configs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  worker_type TEXT NOT NULL CHECK (worker_type IN ('fetcher', 'suggestion', 'apply', 'logger')),

  -- Worker-specific settings
  enabled BOOLEAN NOT NULL DEFAULT true,
  max_concurrent_tasks INTEGER DEFAULT 1 CHECK (max_concurrent_tasks BETWEEN 1 AND 10),

  -- Worker-type-specific rate limits (NULL means use global defaults)
  max_tasks_per_hour INTEGER,

  -- Fetcher-specific settings
  fetcher_batch_size INTEGER DEFAULT 200 CHECK (fetcher_batch_size BETWEEN 1 AND 1000),

  -- Suggestion-specific settings
  suggestion_model TEXT DEFAULT 'gpt-4',
  suggestion_max_tokens INTEGER DEFAULT 2000,

  -- Logger-specific settings
  logger_batch_size INTEGER DEFAULT 100 CHECK (logger_batch_size BETWEEN 10 AND 1000),

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id),

  -- Unique constraint: one config per workspace per worker type
  UNIQUE(workspace_id, worker_type)
);

-- Create indexes for efficient lookups
CREATE INDEX idx_worker_configs_workspace ON worker_configs(workspace_id);
CREATE INDEX idx_worker_configs_type ON worker_configs(worker_type);
CREATE INDEX idx_worker_configs_enabled ON worker_configs(workspace_id, worker_type, enabled);

-- Add comments
COMMENT ON TABLE worker_configs IS 'Worker-type-specific configuration per workspace';
COMMENT ON COLUMN worker_configs.enabled IS 'Whether this worker type is enabled for the workspace';
COMMENT ON COLUMN worker_configs.max_concurrent_tasks IS 'Maximum concurrent tasks for this worker type (1-10)';
COMMENT ON COLUMN worker_configs.max_tasks_per_hour IS 'Rate limit: maximum tasks per hour for this worker type';

-- ===================================================================
-- UPDATE agent_configs TO BE GLOBAL-ONLY
-- ===================================================================

-- Remove worker-type-specific columns from agent_configs (they move to worker_configs)
-- Keep only global workspace settings:
-- - poll_interval_ms (how often workers poll for tasks)
-- - heartbeat_interval_ms (how often workers send heartbeats)
-- - log_level (global logging level for all workers)
-- - log_retention_days (how long to keep logs)
-- - log_cleanup_interval_ms (how often to clean up old logs)
-- - enabled_task_types (DEPRECATED - will be removed in favor of worker_configs.enabled)

-- Add a comment to clarify the new role of agent_configs
COMMENT ON TABLE agent_configs IS 'Global workspace-level settings for all agents. Worker-specific settings are in worker_configs table.';

-- ===================================================================
-- MIGRATE EXISTING DATA
-- ===================================================================

-- Create default worker configs for each workspace
INSERT INTO worker_configs (workspace_id, worker_type, enabled, max_concurrent_tasks)
SELECT
  w.id AS workspace_id,
  worker_type,
  true AS enabled,
  1 AS max_concurrent_tasks
FROM workspaces w
CROSS JOIN (
  VALUES ('fetcher'), ('suggestion'), ('apply'), ('logger')
) AS types(worker_type)
ON CONFLICT (workspace_id, worker_type) DO NOTHING;

-- Update enabled state from agent_configs.enabled_task_types if it exists
UPDATE worker_configs wc
SET enabled = (
  SELECT CASE
    WHEN wc.worker_type = ANY(ac.enabled_task_types) THEN true
    ELSE false
  END
  FROM agent_configs ac
  WHERE ac.workspace_id = wc.workspace_id
)
WHERE EXISTS (
  SELECT 1 FROM agent_configs ac
  WHERE ac.workspace_id = wc.workspace_id
  AND ac.enabled_task_types IS NOT NULL
);

-- ===================================================================
-- ADD RLS POLICIES
-- ===================================================================

-- Enable RLS on worker_configs
ALTER TABLE worker_configs ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view worker configs for their workspaces
CREATE POLICY "Users can view worker configs for their workspaces"
  ON worker_configs
  FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id
      FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins/Owners can update worker configs for their workspaces
CREATE POLICY "Admins can update worker configs for their workspaces"
  ON worker_configs
  FOR UPDATE
  USING (
    workspace_id IN (
      SELECT workspace_id
      FROM workspace_members
      WHERE user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
    )
  );

-- Policy: Admins/Owners can insert worker configs for their workspaces
CREATE POLICY "Admins can insert worker configs for their workspaces"
  ON worker_configs
  FOR INSERT
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id
      FROM workspace_members
      WHERE user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
    )
  );

-- Consolidated migration: Job → Task terminology + Logging system
-- Handles current state: background_jobs table with 'type' column using background_job_type enum

-- ===================================================================
-- PHASE 1: RENAME ENUMS AND UPDATE VALUES
-- ===================================================================

-- Rename background_job_type enum to worker_task_type and update values
ALTER TYPE background_job_type RENAME TO worker_task_type;

-- Add new LOGGER value to enum
ALTER TYPE worker_task_type ADD VALUE IF NOT EXISTS 'LOGGER';

-- Rename enum values (PostgreSQL doesn't support renaming enum values directly)
-- We'll handle the old values in application code during transition
-- For now, add the new lowercase values
ALTER TYPE worker_task_type ADD VALUE IF NOT EXISTS 'fetcher';
ALTER TYPE worker_task_type ADD VALUE IF NOT EXISTS 'suggestion';
ALTER TYPE worker_task_type ADD VALUE IF NOT EXISTS 'apply';
ALTER TYPE worker_task_type ADD VALUE IF NOT EXISTS 'logger';

-- Rename background_job_status to worker_task_status
ALTER TYPE background_job_status RENAME TO worker_task_status;

-- ===================================================================
-- PHASE 2: RENAME TABLE AND COLUMNS
-- ===================================================================

-- Rename table
ALTER TABLE background_jobs RENAME TO worker_tasks;

-- Rename columns
ALTER TABLE worker_tasks RENAME COLUMN type TO task_type;
ALTER TABLE worker_tasks RENAME COLUMN locked_by TO locked_by_worker;
ALTER TABLE worker_tasks RENAME COLUMN max_attempts TO max_retry_attempts;
ALTER TABLE worker_tasks RENAME COLUMN last_error TO error;
ALTER TABLE worker_tasks RENAME COLUMN processed_at TO completed_at;

-- Add result column if it doesn't exist
ALTER TABLE worker_tasks ADD COLUMN IF NOT EXISTS result JSONB;

-- ===================================================================
-- PHASE 3: UPDATE INDEXES
-- ===================================================================

-- Rename indexes
ALTER INDEX IF EXISTS idx_background_jobs_status_type RENAME TO idx_worker_tasks_status_type;
ALTER INDEX IF EXISTS idx_background_jobs_workspace_status RENAME TO idx_worker_tasks_workspace_status;
ALTER INDEX IF EXISTS idx_background_jobs_created_at RENAME TO idx_worker_tasks_created_at;
ALTER INDEX IF EXISTS idx_background_jobs_locked_at RENAME TO idx_worker_tasks_locked_at;

-- ===================================================================
-- PHASE 4: ADD LOGGING CONFIGURATION TO agent_configs
-- ===================================================================

-- Add log configuration columns to agent_configs table
ALTER TABLE agent_configs
  ADD COLUMN IF NOT EXISTS log_level TEXT DEFAULT 'info'
    CHECK (log_level IN ('debug', 'info', 'warn', 'error')),
  ADD COLUMN IF NOT EXISTS log_retention_days INTEGER DEFAULT 7
    CHECK (log_retention_days BETWEEN 1 AND 30),
  ADD COLUMN IF NOT EXISTS log_cleanup_interval_ms INTEGER DEFAULT 3600000
    CHECK (log_cleanup_interval_ms >= 300000);

COMMENT ON COLUMN agent_configs.log_level IS 'Logging level for agents in this workspace (debug, info, warn, error)';
COMMENT ON COLUMN agent_configs.log_retention_days IS 'Number of days to retain logs (1-30)';
COMMENT ON COLUMN agent_configs.log_cleanup_interval_ms IS 'Interval for running log cleanup in milliseconds (minimum 5 minutes)';

-- Update default enabled_task_types to include logger
ALTER TABLE agent_configs
  ALTER COLUMN enabled_task_types SET DEFAULT ARRAY['fetcher', 'suggestion', 'apply', 'logger'];

-- ===================================================================
-- PHASE 5: OPTIMIZE agent_signals FOR LOG QUERIES
-- ===================================================================

CREATE INDEX IF NOT EXISTS idx_agent_signals_logs
  ON agent_signals(workspace_id, signal_type, severity, received_at DESC)
  WHERE signal_type = 'log';

CREATE INDEX IF NOT EXISTS idx_agent_signals_message_search
  ON agent_signals USING gin(to_tsvector('english', message))
  WHERE signal_type = 'log' AND message IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_agent_signals_cleanup
  ON agent_signals(signal_type, received_at)
  WHERE signal_type = 'log';

COMMENT ON INDEX idx_agent_signals_logs IS 'Optimized index for log queries by workspace and severity';
COMMENT ON INDEX idx_agent_signals_message_search IS 'Full-text search index for log messages';
COMMENT ON INDEX idx_agent_signals_cleanup IS 'Index for efficient log cleanup by retention period';

-- Migration: Worker Settings
-- Description: Adds worker_settings JSONB for per-worker configuration and new task types

-- ============================================================================
-- ADD WORKER_SETTINGS COLUMN
-- ============================================================================
-- Stores per-worker configuration as JSONB for flexibility

ALTER TABLE agent_configs
ADD COLUMN IF NOT EXISTS worker_settings JSONB DEFAULT '{}'::jsonb;

-- ============================================================================
-- UPDATE AGENT_TASKS TO SUPPORT NEW TASK TYPES
-- ============================================================================
-- Add logger and maintain task types

ALTER TABLE agent_tasks
DROP CONSTRAINT IF EXISTS agent_tasks_task_type_check;

ALTER TABLE agent_tasks
ADD CONSTRAINT agent_tasks_task_type_check
CHECK (task_type IN (
  'ado_sync',
  'clarity_suggestion',
  'consensus_evaluation',
  'fetcher',
  'suggestion',
  'apply',
  'logger',
  'maintain'
));

-- ============================================================================
-- MIGRATE EXISTING DATA TO WORKER_SETTINGS
-- ============================================================================
-- Migrate existing settings into worker_settings JSONB structure

UPDATE agent_configs
SET worker_settings = jsonb_build_object(
  'fetcher', jsonb_build_object(
    'enabled', CASE
      WHEN 'fetcher' = ANY(enabled_task_types) OR 'ado_sync' = ANY(enabled_task_types)
      THEN true
      ELSE false
    END,
    'poll_interval_ms', poll_interval_ms
  ),
  'suggestion', jsonb_build_object(
    'enabled', CASE
      WHEN 'suggestion' = ANY(enabled_task_types) OR 'clarity_suggestion' = ANY(enabled_task_types)
      THEN true
      ELSE false
    END
  ),
  'apply', jsonb_build_object(
    'enabled', CASE
      WHEN 'apply' = ANY(enabled_task_types) OR 'consensus_evaluation' = ANY(enabled_task_types)
      THEN true
      ELSE false
    END
  ),
  'logger', jsonb_build_object(
    'enabled', CASE
      WHEN 'logger' = ANY(enabled_task_types)
      THEN true
      ELSE false
    END,
    'log_level', COALESCE(log_level, 'info'),
    'poll_interval_ms', 10000
  ),
  'maintain', jsonb_build_object(
    'enabled', false,
    'retention_days', COALESCE(log_retention_days, 7),
    'cleanup_interval_ms', COALESCE(log_cleanup_interval_ms, 3600000)
  )
)
WHERE worker_settings = '{}'::jsonb OR worker_settings IS NULL;

-- ============================================================================
-- ADD COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON COLUMN agent_configs.worker_settings IS 'Per-worker configuration settings as JSONB. Structure: { fetcher: { enabled, poll_interval_ms }, suggestion: { enabled }, apply: { enabled }, logger: { enabled, log_level, poll_interval_ms }, maintain: { enabled, retention_days, cleanup_interval_ms } }';

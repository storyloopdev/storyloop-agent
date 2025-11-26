-- Migration: Task Poll Architecture
-- Description: Adds task_poll_interval_ms for global task polling and renames
--              worker settings from poll_interval_ms to schedule_interval_ms

-- ============================================================================
-- ADD TASK_POLL_INTERVAL_MS COLUMN
-- ============================================================================
-- Global setting for how often the agent polls for tasks (5m/15m/60m)
-- Default: 300000ms = 5 minutes

ALTER TABLE agent_configs
ADD COLUMN IF NOT EXISTS task_poll_interval_ms INTEGER DEFAULT 300000;

-- ============================================================================
-- MIGRATE WORKER_SETTINGS KEY NAMES
-- ============================================================================
-- Rename poll_interval_ms -> schedule_interval_ms for fetcher and logger
-- Rename cleanup_interval_ms -> schedule_interval_ms for maintain
-- These represent how often each worker creates tasks, not how often they poll

-- Update fetcher: poll_interval_ms -> schedule_interval_ms
-- Default to 8h (28800000ms) for fetcher schedule
UPDATE agent_configs
SET worker_settings = jsonb_set(
  worker_settings #- '{fetcher,poll_interval_ms}',
  '{fetcher,schedule_interval_ms}',
  COALESCE(worker_settings->'fetcher'->'poll_interval_ms', '28800000')::jsonb
)
WHERE worker_settings->'fetcher'->'poll_interval_ms' IS NOT NULL;

-- Update logger: poll_interval_ms -> schedule_interval_ms
UPDATE agent_configs
SET worker_settings = jsonb_set(
  worker_settings #- '{logger,poll_interval_ms}',
  '{logger,schedule_interval_ms}',
  COALESCE(worker_settings->'logger'->'poll_interval_ms', '30000')::jsonb
)
WHERE worker_settings->'logger'->'poll_interval_ms' IS NOT NULL;

-- Update maintain: cleanup_interval_ms -> schedule_interval_ms
UPDATE agent_configs
SET worker_settings = jsonb_set(
  worker_settings #- '{maintain,cleanup_interval_ms}',
  '{maintain,schedule_interval_ms}',
  COALESCE(worker_settings->'maintain'->'cleanup_interval_ms', '21600000')::jsonb
)
WHERE worker_settings->'maintain'->'cleanup_interval_ms' IS NOT NULL;

-- ============================================================================
-- UPDATE DOCUMENTATION COMMENT
-- ============================================================================

COMMENT ON COLUMN agent_configs.task_poll_interval_ms IS 'How often the agent polls for tasks in milliseconds. Options: 300000 (5m), 900000 (15m), 3600000 (60m). Default: 300000';

COMMENT ON COLUMN agent_configs.worker_settings IS 'Per-worker configuration settings as JSONB. Structure: { fetcher: { enabled, schedule_interval_ms }, suggestion: { enabled }, apply: { enabled }, logger: { enabled, log_level, schedule_interval_ms }, maintain: { enabled, retention_days, schedule_interval_ms } }';

-- Migration: Agent Architecture
-- Description: Adds tables for per-organization agent model with control plane architecture

-- ============================================================================
-- AGENT KEYS TABLE
-- ============================================================================
-- Stores API keys for agent authentication (one active key per workspace)
CREATE TABLE IF NOT EXISTS agent_keys (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,

  -- Key information
  key_hash TEXT UNIQUE NOT NULL, -- bcrypt hash of API key
  key_prefix TEXT NOT NULL, -- First 8-12 chars for display (e.g., "agnt_abc...")
  name TEXT, -- User-friendly agent name

  -- Status
  enabled BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ, -- Optional expiration

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Ensure only one active key per workspace (enforced in app logic for enabled=true)
  CONSTRAINT unique_active_agent_per_workspace UNIQUE(workspace_id, enabled)
);

-- Indexes for agent_keys
CREATE INDEX idx_agent_keys_workspace ON agent_keys(workspace_id);
CREATE INDEX idx_agent_keys_key_hash ON agent_keys(key_hash);
CREATE INDEX idx_agent_keys_enabled ON agent_keys(enabled) WHERE enabled = true;

-- ============================================================================
-- AGENT CONFIGS TABLE
-- ============================================================================
-- Stores configuration for each workspace's agent
CREATE TABLE IF NOT EXISTS agent_configs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,

  -- Polling configuration
  poll_interval_ms INTEGER NOT NULL DEFAULT 30000, -- How often agent polls for config (default: 30s)
  heartbeat_interval_ms INTEGER NOT NULL DEFAULT 60000, -- Heartbeat frequency (default: 60s)

  -- Task configuration
  enabled_task_types TEXT[] NOT NULL DEFAULT ARRAY['ADO_SYNC', 'CLARITY_SUGGESTION', 'CONSENSUS_EVALUATION'],
  max_concurrent_tasks INTEGER NOT NULL DEFAULT 1,

  -- Rate limiting (enforced backend-side)
  max_ado_syncs_per_hour INTEGER NOT NULL DEFAULT 12, -- 5min intervals
  max_clarity_requests_per_hour INTEGER NOT NULL DEFAULT 60,
  max_openai_tokens_per_hour INTEGER NOT NULL DEFAULT 100000,

  -- Version tracking
  config_version TEXT NOT NULL DEFAULT 'v1',

  -- Timestamps
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  UNIQUE(workspace_id)
);

-- Indexes for agent_configs
CREATE INDEX idx_agent_configs_workspace ON agent_configs(workspace_id);

-- ============================================================================
-- AGENT SIGNALS TABLE
-- ============================================================================
-- Stores heartbeats, logs, and telemetry from agents
CREATE TABLE IF NOT EXISTS agent_signals (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  agent_key_id TEXT NOT NULL REFERENCES agent_keys(id) ON DELETE CASCADE,

  -- Signal information
  signal_type TEXT NOT NULL CHECK (signal_type IN (
    'heartbeat',
    'task_started',
    'task_completed',
    'task_failed',
    'log',
    'agent_starting',
    'agent_stopping',
    'config_updated',
    'error'
  )),

  -- Signal data
  payload JSONB,
  severity TEXT CHECK (severity IN ('debug', 'info', 'warn', 'error')),
  message TEXT,

  -- Timestamp
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for agent_signals
CREATE INDEX idx_agent_signals_workspace_type_received
  ON agent_signals(workspace_id, signal_type, received_at DESC);
CREATE INDEX idx_agent_signals_agent_key
  ON agent_signals(agent_key_id, received_at DESC);
CREATE INDEX idx_agent_signals_received_at
  ON agent_signals(received_at DESC);

-- ============================================================================
-- AGENT TASKS TABLE
-- ============================================================================
-- Stores tasks assigned to agents (replaces background_jobs for agent model)
CREATE TABLE IF NOT EXISTS agent_tasks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  agent_key_id TEXT REFERENCES agent_keys(id) ON DELETE SET NULL,

  -- Task information
  task_type TEXT NOT NULL CHECK (task_type IN (
    'ado_sync',
    'clarity_suggestion',
    'consensus_evaluation'
  )),
  payload JSONB,

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN (
    'PENDING',    -- Waiting to be claimed
    'CLAIMED',    -- Agent has claimed but not started
    'RUNNING',    -- Agent is actively processing
    'COMPLETED',  -- Successfully completed
    'FAILED'      -- Failed after all retries
  )),

  -- Scheduling
  priority INTEGER NOT NULL DEFAULT 0,
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Execution tracking
  claimed_at TIMESTAMPTZ,
  claimed_by TEXT, -- agent_key_id that claimed it
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Results
  result JSONB,
  error TEXT,

  -- Retry logic
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,

  -- Unique key for idempotency
  unique_key TEXT UNIQUE,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for agent_tasks
CREATE INDEX idx_agent_tasks_workspace_status
  ON agent_tasks(workspace_id, status, priority DESC, scheduled_at ASC);
CREATE INDEX idx_agent_tasks_status_scheduled
  ON agent_tasks(status, scheduled_at)
  WHERE status = 'PENDING';
CREATE INDEX idx_agent_tasks_claimed_by
  ON agent_tasks(claimed_by)
  WHERE status IN ('CLAIMED', 'RUNNING');
CREATE INDEX idx_agent_tasks_unique_key
  ON agent_tasks(unique_key)
  WHERE unique_key IS NOT NULL;

-- ============================================================================
-- WORKSPACE UPDATES
-- ============================================================================
-- Add agent tracking fields to workspaces table
ALTER TABLE workspaces
  ADD COLUMN IF NOT EXISTS agent_installed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS agent_version TEXT,
  ADD COLUMN IF NOT EXISTS agent_last_heartbeat_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS agent_status TEXT DEFAULT 'not_installed'
    CHECK (agent_status IN ('not_installed', 'online', 'offline', 'warning'));

-- ============================================================================
-- MIGRATION HELPERS
-- ============================================================================

-- Function to generate a secure agent API key
CREATE OR REPLACE FUNCTION generate_agent_key()
RETURNS TEXT AS $$
DECLARE
  characters TEXT := 'abcdefghijklmnopqrstuvwxyz0123456789';
  key_length INTEGER := 32;
  result TEXT := 'agnt_';
  i INTEGER;
BEGIN
  FOR i IN 1..key_length LOOP
    result := result || substr(characters, floor(random() * length(characters) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to update workspace agent status based on heartbeat
CREATE OR REPLACE FUNCTION update_workspace_agent_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Update workspace agent status when heartbeat is received
  IF NEW.signal_type = 'heartbeat' THEN
    UPDATE workspaces
    SET
      agent_last_heartbeat_at = NEW.received_at,
      agent_status = 'online'
    WHERE id = NEW.workspace_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update workspace agent status on heartbeat
CREATE TRIGGER update_workspace_agent_status_trigger
AFTER INSERT ON agent_signals
FOR EACH ROW
WHEN (NEW.signal_type = 'heartbeat')
EXECUTE FUNCTION update_workspace_agent_status();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE agent_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_tasks ENABLE ROW LEVEL SECURITY;

-- Agent Keys policies
CREATE POLICY "Users can view agent keys for their workspaces"
  ON agent_keys FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage agent keys for their workspaces"
  ON agent_keys FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
    )
  );

-- Agent Configs policies
CREATE POLICY "Users can view agent configs for their workspaces"
  ON agent_configs FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage agent configs for their workspaces"
  ON agent_configs FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
    )
  );

-- Agent Signals policies
CREATE POLICY "Users can view agent signals for their workspaces"
  ON agent_signals FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- Note: Agent signals are inserted via service role, no user insert policy needed

-- Agent Tasks policies
CREATE POLICY "Users can view agent tasks for their workspaces"
  ON agent_tasks FOR SELECT
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage agent tasks for their workspaces"
  ON agent_tasks FOR ALL
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
    )
  );

-- ============================================================================
-- SAMPLE DATA (for development/testing)
-- ============================================================================
-- Uncomment to add sample data

-- INSERT INTO agent_configs (workspace_id, enabled_task_types, config_version)
-- SELECT id, ARRAY['ADO_SYNC', 'CLARITY_SUGGESTION'], 'v1'
-- FROM workspaces
-- ON CONFLICT (workspace_id) DO NOTHING;

-- ============================================================================
-- CLEANUP OLD TABLES (PHASE 5 - DO NOT RUN YET)
-- ============================================================================
-- These will be run after successful migration to new agent model

-- ALTER TABLE agents RENAME TO legacy_agents;
-- ALTER TABLE background_jobs RENAME TO legacy_background_jobs;
-- adno Initial Schema Migration
-- This migration creates all tables for the adno application
-- Note: NO users table - using Supabase Auth (auth.users) for user management

-- ============================================================================
-- ENUMS
-- ============================================================================

CREATE TYPE field AS ENUM ('TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA');
CREATE TYPE vote_resolution AS ENUM ('YES', 'NO');
CREATE TYPE candidate_status AS ENUM ('PENDING', 'ACCEPTED', 'NEEDS_REVISION');
CREATE TYPE sync_status AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');
CREATE TYPE candidate_kind AS ENUM ('ADO_WORK_ITEM', 'AI_SUGGESTION', 'APPROVED_SUGGESTION');
CREATE TYPE point_event_type AS ENUM ('CLARITY_VOTE', 'SUGGESTION_APPROVED', 'FIRST_APPROVAL');
CREATE TYPE background_job_type AS ENUM ('CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION');
CREATE TYPE background_job_status AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');
CREATE TYPE agent_status AS ENUM ('IDLE', 'PROCESSING', 'OFFLINE');
CREATE TYPE agent_type AS ENUM ('CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION');
CREATE TYPE user_role AS ENUM ('ADMIN', 'USER');

-- ============================================================================
-- CANDIDATES TABLE
-- ============================================================================

CREATE TABLE candidates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  slug TEXT UNIQUE NOT NULL,
  field field NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  acceptance_criteria TEXT NOT NULL,
  context JSONB,
  status candidate_status NOT NULL DEFAULT 'PENDING',
  kind candidate_kind NOT NULL DEFAULT 'ADO_WORK_ITEM',
  approval_count INTEGER NOT NULL DEFAULT 0,
  approval_reached BOOLEAN NOT NULL DEFAULT false,
  clarity_score DOUBLE PRECISION,
  clarity_hash TEXT,
  clarity_report JSONB,
  clarity_updated_at TIMESTAMPTZ,
  source_candidate_id TEXT,
  ado_work_item_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (source_candidate_id) REFERENCES candidates(id) ON DELETE SET NULL
);

CREATE INDEX idx_candidates_ado_work_item_id ON candidates(ado_work_item_id);
CREATE INDEX idx_candidates_status_updated_at ON candidates(status, updated_at);
CREATE INDEX idx_candidates_source_candidate_id ON candidates(source_candidate_id);
CREATE INDEX idx_candidates_kind_status_updated_at ON candidates(kind, status, updated_at);

-- ============================================================================
-- VOTES TABLE
-- ============================================================================

CREATE TABLE votes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  candidate_id TEXT NOT NULL,
  resolution vote_resolution NOT NULL,
  reviewer_id UUID,  -- References auth.users.id
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE(candidate_id, reviewer_id)
);

CREATE INDEX idx_votes_candidate_id_created_at ON votes(candidate_id, created_at);

-- ============================================================================
-- REVIEW ACTIONS TABLE
-- ============================================================================

CREATE TABLE review_actions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  candidate_id TEXT NOT NULL,
  reviewer_id UUID,  -- References auth.users.id
  resolution vote_resolution NOT NULL,
  clarity_score DOUBLE PRECISION,
  clarity_report JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX idx_review_actions_candidate_id_recorded_at ON review_actions(candidate_id, recorded_at);

-- ============================================================================
-- BACKGROUND JOBS TABLE
-- ============================================================================

CREATE TABLE background_jobs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  type background_job_type NOT NULL,
  status background_job_status NOT NULL DEFAULT 'PENDING',
  payload JSONB,
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  last_error TEXT,
  run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  locked_at TIMESTAMPTZ,
  locked_by TEXT,
  unique_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_background_jobs_status_run_at ON background_jobs(status, run_at);
CREATE INDEX idx_background_jobs_type_status ON background_jobs(type, status);
CREATE INDEX idx_background_jobs_locked_at ON background_jobs(locked_at);

-- ============================================================================
-- AGENTS TABLE
-- ============================================================================

CREATE TABLE agents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  worker_id TEXT UNIQUE NOT NULL,
  name TEXT,
  type agent_type NOT NULL DEFAULT 'CLARITY_SUGGESTION',
  status agent_status NOT NULL DEFAULT 'IDLE',
  enabled BOOLEAN NOT NULL DEFAULT true,
  last_heartbeat_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  jobs_processed INTEGER NOT NULL DEFAULT 0,
  jobs_succeeded INTEGER NOT NULL DEFAULT 0,
  jobs_failed INTEGER NOT NULL DEFAULT 0,
  avg_processing_ms DOUBLE PRECISION,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_agents_type_status_last_heartbeat_at ON agents(type, status, last_heartbeat_at);
CREATE INDEX idx_agents_worker_id ON agents(worker_id);
CREATE INDEX idx_agents_type_enabled ON agents(type, enabled);

-- ============================================================================
-- SETTINGS TABLE
-- ============================================================================

CREATE TABLE settings (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,

  -- Azure DevOps
  organization TEXT NOT NULL,
  project TEXT NOT NULL,
  team TEXT,
  pat_token_encrypted TEXT NOT NULL,
  metadata_fields TEXT[] NOT NULL DEFAULT '{}',
  last_sync_at TIMESTAMPTZ,
  last_sync_item_count INTEGER,

  -- Clarity Scoring (Azure OpenAI)
  clarity_endpoint TEXT,
  clarity_deployment TEXT,
  clarity_api_key_encrypted TEXT,
  clarity_rules TEXT[] NOT NULL DEFAULT '{}',
  clarity_updated_at TIMESTAMPTZ,

  -- Leaderboard
  approval_threshold INTEGER NOT NULL DEFAULT 3,
  suggestion_points INTEGER NOT NULL DEFAULT 10,
  first_approval_bonus INTEGER NOT NULL DEFAULT 5,
  clarity_vote_points INTEGER NOT NULL DEFAULT 1,

  -- Setup
  setup_complete BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(organization, project)
);

-- ============================================================================
-- SYNC RUNS TABLE
-- ============================================================================

CREATE TABLE sync_runs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  configuration_id TEXT NOT NULL,
  status sync_status NOT NULL DEFAULT 'RUNNING',
  scope TEXT NOT NULL,
  fetched INTEGER NOT NULL DEFAULT 0,
  imported INTEGER NOT NULL DEFAULT 0,
  updated INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  details JSONB,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  duration_ms INTEGER,
  FOREIGN KEY (configuration_id) REFERENCES settings(id) ON DELETE CASCADE
);

CREATE INDEX idx_sync_runs_configuration_id_started_at ON sync_runs(configuration_id, started_at);

-- ============================================================================
-- POINT EVENTS TABLE
-- ============================================================================

CREATE TABLE point_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id UUID NOT NULL,  -- References auth.users.id
  point_value INTEGER NOT NULL,  -- Can be negative for penalties
  event_type point_event_type NOT NULL,
  source_candidate_id TEXT,
  metadata JSONB,  -- Context: field, resolution, rank, etc.
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  FOREIGN KEY (source_candidate_id) REFERENCES candidates(id) ON DELETE SET NULL,
  UNIQUE(source_candidate_id, event_type, user_id)  -- Idempotency: prevent duplicate awards
);

CREATE INDEX idx_point_events_user_id_awarded_at ON point_events(user_id, awarded_at);
CREATE INDEX idx_point_events_source_candidate_id_event_type_user_id ON point_events(source_candidate_id, event_type, user_id);
CREATE INDEX idx_point_events_awarded_at ON point_events(awarded_at);
CREATE INDEX idx_point_events_event_type_awarded_at ON point_events(event_type, awarded_at);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to all relevant tables
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_background_jobs_updated_at BEFORE UPDATE ON background_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agents_updated_at BEFORE UPDATE ON agents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
-- Note: RLS policies will be added in a separate migration after testing
-- This allows for easier development and debugging

-- Enable RLS on all tables (policies will be added separately)
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_events ENABLE ROW LEVEL SECURITY;

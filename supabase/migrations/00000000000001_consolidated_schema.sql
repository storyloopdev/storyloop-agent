-- ============================================================================
-- CONSOLIDATED SCHEMA MIGRATION
-- ============================================================================
-- This migration establishes the complete database schema with consistent naming.
-- Replaces all previous migrations for a clean start.

-- ============================================================================
-- ENUMS
-- ============================================================================

-- User role enum (global user permissions)
CREATE TYPE user_role AS ENUM ('ADMIN', 'USER');

-- Workspace member role enum (workspace-specific permissions)
CREATE TYPE workspace_role AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- Invitation status enum
CREATE TYPE invitation_status AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');

-- Field type enum (which field is being reviewed)
CREATE TYPE field_type AS ENUM ('TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA');

-- Candidate status enum (review lifecycle)
CREATE TYPE candidate_status AS ENUM ('PENDING', 'ACCEPTED', 'NEEDS_REVISION');

-- Vote resolution enum (user decision)
CREATE TYPE vote_resolution AS ENUM ('YES', 'NO');

-- Candidate kind enum (source of the candidate)
CREATE TYPE candidate_kind AS ENUM ('ADO_WORK_ITEM', 'AI_SUGGESTION', 'APPROVED_SUGGESTION');

-- Point event type enum (gamification event types)
CREATE TYPE point_event_type AS ENUM ('SUGGESTION_VOTE', 'SUGGESTION_APPROVED', 'FIRST_APPROVAL');

-- Background job type enum (async job categories)
CREATE TYPE background_job_type AS ENUM ('SUGGESTION', 'FETCHER', 'APPLY');

-- Background job status enum (job lifecycle)
CREATE TYPE background_job_status AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- Agent status enum (worker health states)
CREATE TYPE agent_status AS ENUM ('IDLE', 'PROCESSING', 'OFFLINE');

-- Agent type enum (worker specializations)
CREATE TYPE agent_type AS ENUM ('SUGGESTION', 'FETCHER', 'APPLY');

-- Sync status enum (ADO sync run results)
CREATE TYPE sync_status AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');

-- ============================================================================
-- CORE WORKSPACE TABLES
-- ============================================================================

-- Workspaces table (top-level tenant isolation)
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,

  -- Azure DevOps configuration
  ado_organization TEXT,
  ado_project TEXT,
  ado_team TEXT,
  ado_pat_token_encrypted TEXT,
  ado_metadata_fields TEXT[] DEFAULT ARRAY[]::TEXT[],
  ado_last_sync_at TIMESTAMPTZ,
  ado_last_sync_item_count INTEGER,

  -- Suggestion scoring configuration (Azure OpenAI per workspace)
  suggestion_endpoint TEXT,
  suggestion_deployment TEXT,
  suggestion_api_key_encrypted TEXT,
  suggestion_rules TEXT[] DEFAULT '{}',
  suggestion_updated_at TIMESTAMPTZ,

  -- Agent status tracking
  agent_installed_at TIMESTAMPTZ,
  agent_last_heartbeat_at TIMESTAMPTZ,
  agent_version TEXT,
  agent_status TEXT,

  -- Gamification configuration
  approval_threshold INTEGER NOT NULL DEFAULT 3,
  suggestion_vote_points INTEGER NOT NULL DEFAULT 1,
  suggestion_points INTEGER NOT NULL DEFAULT 5,
  first_approval_bonus INTEGER NOT NULL DEFAULT 10,

  -- Onboarding state
  current_onboarding_step TEXT,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Workspace members table (user membership in workspaces)
CREATE TABLE workspace_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role workspace_role NOT NULL DEFAULT 'MEMBER',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  invited_at TIMESTAMPTZ,
  invited_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

-- Workspace invitations table (token-based invitation system)
CREATE TABLE workspace_invitations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role workspace_role NOT NULL DEFAULT 'MEMBER',
  token TEXT UNIQUE NOT NULL,
  status invitation_status NOT NULL DEFAULT 'PENDING',
  invited_by TEXT NOT NULL,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_by TEXT,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- CANDIDATE & REVIEW TABLES
-- ============================================================================

-- Candidates table (work items to be reviewed)
CREATE TABLE candidates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,

  -- Work item content
  title TEXT,
  description TEXT,
  acceptance_criteria TEXT,
  field field_type NOT NULL,

  -- Metadata
  kind candidate_kind NOT NULL DEFAULT 'ADO_WORK_ITEM',
  status candidate_status NOT NULL DEFAULT 'PENDING',
  context JSONB,

  -- Azure DevOps link
  ado_work_item_id TEXT,
  ado_created_date TIMESTAMPTZ,
  ado_changed_date TIMESTAMPTZ,

  -- AI suggestion scoring
  suggestion_score DOUBLE PRECISION,
  suggestion_hash TEXT,
  suggestion_report JSONB,
  suggestion_updated_at TIMESTAMPTZ,

  -- Approval tracking
  approval_count INTEGER NOT NULL DEFAULT 0,
  approval_reached BOOLEAN NOT NULL DEFAULT false,

  -- Suggestion relationship
  source_candidate_id TEXT REFERENCES candidates(id) ON DELETE SET NULL,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Votes table (user review decisions)
CREATE TABLE votes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  reviewer_id UUID,
  resolution vote_resolution NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Review actions table (immutable audit trail of all reviews)
CREATE TABLE review_actions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL,
  reviewer_id UUID,
  resolution vote_resolution NOT NULL,
  suggestion_score DOUBLE PRECISION,
  suggestion_report JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- ============================================================================
-- BACKGROUND JOB TABLES
-- ============================================================================

-- Background jobs table (async job queue)
CREATE TABLE background_jobs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT REFERENCES workspaces(id) ON DELETE CASCADE,
  type background_job_type NOT NULL,
  status background_job_status NOT NULL DEFAULT 'PENDING',
  payload JSONB,
  unique_key TEXT UNIQUE,

  -- Execution tracking
  run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_by TEXT,
  locked_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,

  -- Retry logic
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  last_error TEXT,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agents table (background worker registration and health tracking)
CREATE TABLE agents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT REFERENCES workspaces(id) ON DELETE CASCADE,
  worker_id TEXT UNIQUE NOT NULL,
  name TEXT,
  type agent_type NOT NULL DEFAULT 'SUGGESTION',
  status agent_status NOT NULL DEFAULT 'IDLE',
  enabled BOOLEAN NOT NULL DEFAULT true,
  last_heartbeat_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  jobs_processed INTEGER NOT NULL DEFAULT 0,
  jobs_succeeded INTEGER NOT NULL DEFAULT 0,
  jobs_failed INTEGER NOT NULL DEFAULT 0,
  avg_processing_ms DOUBLE PRECISION,
  metadata JSONB,
  current_version TEXT,
  last_version_check_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agent keys table (API keys for agent authentication)
CREATE TABLE agent_keys (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT,
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by TEXT
);

-- Agent tasks table (task queue for agents)
CREATE TABLE agent_tasks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  agent_key_id TEXT REFERENCES agent_keys(id) ON DELETE SET NULL,

  -- Task information
  task_type TEXT NOT NULL CHECK (task_type IN (
    'fetcher',
    'suggestion',
    'apply',
    'logger',
    'maintain'
  )),
  payload JSONB,

  -- Status tracking
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN (
    'PENDING',
    'CLAIMED',
    'RUNNING',
    'COMPLETED',
    'FAILED',
    'CANCELLED'
  )),
  priority INTEGER NOT NULL DEFAULT 0,
  unique_key TEXT UNIQUE,

  -- Execution tracking
  scheduled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  claimed_at TIMESTAMPTZ,
  claimed_by TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Retry logic
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  error TEXT,
  result JSONB,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agent signals table (agent-to-server communication)
CREATE TABLE agent_signals (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  agent_key_id TEXT NOT NULL REFERENCES agent_keys(id) ON DELETE CASCADE,
  signal_type TEXT NOT NULL,
  severity TEXT,
  message TEXT,
  payload JSONB,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agent versions table (version management)
CREATE TABLE agent_versions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  version TEXT UNIQUE NOT NULL,
  release_tag TEXT UNIQUE NOT NULL,
  binary_url TEXT NOT NULL,
  checksum_sha256 TEXT NOT NULL,
  release_notes TEXT,
  is_stable BOOLEAN NOT NULL DEFAULT false,
  min_compatible_version TEXT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agent version rollouts table (gradual rollout control)
CREATE TABLE agent_version_rollouts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  version_id TEXT UNIQUE NOT NULL REFERENCES agent_versions(id) ON DELETE CASCADE,
  rollout_percentage INTEGER NOT NULL DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  is_recommended BOOLEAN NOT NULL DEFAULT false,
  is_required BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Agent configs table (per-workspace agent configuration)
CREATE TABLE agent_configs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT UNIQUE NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,

  -- Polling configuration
  poll_interval_ms INTEGER NOT NULL DEFAULT 30000,
  heartbeat_interval_ms INTEGER NOT NULL DEFAULT 60000,

  -- Task configuration
  enabled_task_types TEXT[] NOT NULL DEFAULT ARRAY['FETCHER', 'SUGGESTION', 'APPLY'],
  max_concurrent_tasks INTEGER NOT NULL DEFAULT 1,

  -- Rate limiting (enforced backend-side)
  max_fetcher_requests_per_hour INTEGER NOT NULL DEFAULT 12,
  max_suggestion_requests_per_hour INTEGER NOT NULL DEFAULT 60,
  max_openai_tokens_per_hour INTEGER NOT NULL DEFAULT 100000,

  -- Worker settings (per-worker configuration as JSONB)
  worker_settings JSONB DEFAULT '{}'::jsonb,

  -- Version tracking
  config_version TEXT NOT NULL DEFAULT 'v1',

  -- Audit fields
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by TEXT
);

-- ============================================================================
-- SYNC & GAMIFICATION TABLES
-- ============================================================================

-- Sync runs table (ADO sync history)
CREATE TABLE sync_runs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  scope TEXT NOT NULL,
  status sync_status NOT NULL DEFAULT 'RUNNING',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  duration_ms INTEGER,
  fetched INTEGER NOT NULL DEFAULT 0,
  imported INTEGER NOT NULL DEFAULT 0,
  updated INTEGER NOT NULL DEFAULT 0,
  skipped INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  details JSONB
);

-- Point events table (gamification points tracking)
CREATE TABLE point_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  event_type point_event_type NOT NULL,
  point_value INTEGER NOT NULL,
  source_candidate_id TEXT REFERENCES candidates(id) ON DELETE SET NULL,
  metadata JSONB,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Workspace indexes
CREATE INDEX idx_workspace_members_workspace_id ON workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user_id ON workspace_members(user_id);
CREATE INDEX idx_workspace_invitations_workspace_id ON workspace_invitations(workspace_id);
CREATE INDEX idx_workspace_invitations_token ON workspace_invitations(token);
CREATE INDEX idx_workspace_invitations_status ON workspace_invitations(status);

-- Candidate indexes
CREATE INDEX idx_candidates_workspace_id ON candidates(workspace_id);
CREATE INDEX idx_candidates_status ON candidates(status);
CREATE INDEX idx_candidates_ado_work_item_id ON candidates(ado_work_item_id);
CREATE INDEX idx_candidates_ado_sync ON candidates(workspace_id, ado_work_item_id, ado_changed_date);
CREATE INDEX idx_candidates_source_candidate_id ON candidates(source_candidate_id);

-- Vote indexes
CREATE INDEX idx_votes_workspace_id ON votes(workspace_id);
CREATE INDEX idx_votes_candidate_id ON votes(candidate_id);
CREATE INDEX idx_votes_reviewer_id ON votes(reviewer_id);

-- Review action indexes
CREATE INDEX idx_review_actions_workspace_id ON review_actions(workspace_id);
CREATE INDEX idx_review_actions_candidate_id ON review_actions(candidate_id);

-- Background job indexes
CREATE INDEX idx_background_jobs_workspace_id ON background_jobs(workspace_id);
CREATE INDEX idx_background_jobs_type_status ON background_jobs(type, status);
CREATE INDEX idx_background_jobs_run_at ON background_jobs(run_at) WHERE status = 'PENDING';

-- Agent indexes
CREATE INDEX idx_agents_workspace_id ON agents(workspace_id);
CREATE INDEX idx_agents_worker_id ON agents(worker_id);
CREATE INDEX idx_agents_type ON agents(type);

-- Agent task indexes
CREATE INDEX idx_agent_tasks_workspace_id ON agent_tasks(workspace_id);
CREATE INDEX idx_agent_tasks_status ON agent_tasks(status);
CREATE INDEX idx_agent_tasks_task_type ON agent_tasks(task_type);
CREATE INDEX idx_agent_tasks_scheduled_at ON agent_tasks(scheduled_at) WHERE status = 'PENDING';

-- Sync run indexes
CREATE INDEX idx_sync_runs_workspace_id ON sync_runs(workspace_id);
CREATE INDEX idx_sync_runs_started_at ON sync_runs(started_at DESC);

-- Point event indexes
CREATE INDEX idx_point_events_workspace_id ON point_events(workspace_id);
CREATE INDEX idx_point_events_user_id ON point_events(user_id);
CREATE INDEX idx_point_events_awarded_at ON point_events(awarded_at DESC);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (auth.jwt() -> 'user_metadata' ->> 'role') = 'ADMIN';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is workspace admin
CREATE OR REPLACE FUNCTION is_workspace_admin(ws_id TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user is workspace owner
CREATE OR REPLACE FUNCTION is_workspace_owner(ws_id TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND role = 'OWNER'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user's workspace IDs
CREATE OR REPLACE FUNCTION get_user_workspace_ids()
RETURNS TABLE(workspace_id TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT wm.workspace_id
  FROM workspace_members wm
  WHERE wm.user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get valid invitation
CREATE OR REPLACE FUNCTION get_valid_invitation(token_param TEXT)
RETURNS SETOF workspace_invitations AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM workspace_invitations
  WHERE token = token_param
    AND status = 'PENDING'
    AND expires_at > now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to cleanup expired invitations
CREATE OR REPLACE FUNCTION cleanup_expired_invitations()
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE workspace_invitations
  SET status = 'EXPIRED'
  WHERE status = 'PENDING'
    AND expires_at < now();

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Function to get last ADO sync timestamp
CREATE OR REPLACE FUNCTION get_last_ado_sync_timestamp(p_workspace_id TEXT)
RETURNS TIMESTAMPTZ AS $$
BEGIN
  RETURN (
    SELECT MAX(ado_changed_date)
    FROM candidates
    WHERE workspace_id = p_workspace_id
      AND kind = 'ADO_WORK_ITEM'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate agent key
CREATE OR REPLACE FUNCTION generate_agent_key()
RETURNS TEXT AS $$
BEGIN
  RETURN 'adno_' || encode(gen_random_bytes(32), 'hex');
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to update workspace updated_at timestamp
CREATE OR REPLACE FUNCTION update_workspace_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER workspaces_updated_at
BEFORE UPDATE ON workspaces
FOR EACH ROW
EXECUTE FUNCTION update_workspace_updated_at();

-- ============================================================================
-- GRANTS
-- ============================================================================

-- Grant execute on functions to authenticated users
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION is_workspace_admin(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION is_workspace_owner(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_workspace_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION get_valid_invitation(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_last_ado_sync_timestamp(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION generate_agent_key() TO authenticated;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON COLUMN agent_configs.worker_settings IS 'Per-worker configuration settings as JSONB. Structure: { fetcher: { enabled, poll_interval_ms }, suggestion: { enabled }, apply: { enabled }, logger: { enabled, log_level, poll_interval_ms }, maintain: { enabled, retention_days, cleanup_interval_ms } }';
COMMENT ON COLUMN agent_configs.max_fetcher_requests_per_hour IS 'Rate limit for Azure DevOps API fetcher requests (default: 12/hour = 5min intervals)';
COMMENT ON COLUMN agent_configs.max_suggestion_requests_per_hour IS 'Rate limit for AI suggestion scoring requests (default: 60/hour)';

-- ============================================================================
-- RLS POLICIES & SECURITY DEFINER FIXES
-- ============================================================================
-- Ensures functions properly bypass RLS to prevent infinite recursion
-- Functions must run as postgres owner to bypass RLS

-- Update functions to run as postgres (SECURITY DEFINER + postgres owner)
ALTER FUNCTION get_user_workspace_ids() OWNER TO postgres;
ALTER FUNCTION is_workspace_admin(TEXT) OWNER TO postgres;
ALTER FUNCTION is_workspace_owner(TEXT) OWNER TO postgres;
ALTER FUNCTION is_admin() OWNER TO postgres;

-- Enable RLS on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_signals ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_events ENABLE ROW LEVEL SECURITY;

-- Workspaces policies
CREATE POLICY "Users can read their workspaces"
  ON workspaces FOR SELECT
  TO authenticated
  USING (id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Workspace admins can update workspaces"
  ON workspaces FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(id));

CREATE POLICY "Workspace owners can delete workspaces"
  ON workspaces FOR DELETE
  TO authenticated
  USING (is_workspace_owner(id));

-- Workspace members policies
CREATE POLICY "Users can read their workspace members"
  ON workspace_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR
    workspace_id IN (SELECT get_user_workspace_ids())
  );

CREATE POLICY "Workspace admins can add members"
  ON workspace_members FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_admin(workspace_id));

CREATE POLICY "Workspace admins can update members"
  ON workspace_members FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

CREATE POLICY "Workspace admins can remove members"
  ON workspace_members FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Workspace invitations policies
CREATE POLICY "Workspace admins can read invitations"
  ON workspace_invitations FOR SELECT
  TO authenticated
  USING (is_workspace_admin(workspace_id));

CREATE POLICY "Workspace admins can create invitations"
  ON workspace_invitations FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_admin(workspace_id));

CREATE POLICY "Workspace admins can update invitations"
  ON workspace_invitations FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

CREATE POLICY "Workspace admins can delete invitations"
  ON workspace_invitations FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Candidates policies
CREATE POLICY "Users can read workspace candidates"
  ON candidates FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Users can create workspace candidates"
  ON candidates FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Users can update workspace candidates"
  ON candidates FOR UPDATE
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Workspace admins can delete candidates"
  ON candidates FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Votes policies
CREATE POLICY "Users can read workspace votes"
  ON votes FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Users can create workspace votes"
  ON votes FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- Review actions policies
CREATE POLICY "Users can read workspace review actions"
  ON review_actions FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Users can create workspace review actions"
  ON review_actions FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- Sync runs policies
CREATE POLICY "Workspace admins can read sync runs"
  ON sync_runs FOR SELECT
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Point events policies
CREATE POLICY "Users can read workspace point events"
  ON point_events FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Agents policies
CREATE POLICY "Workspace admins can read agents"
  ON agents FOR SELECT
  TO authenticated
  USING (
    is_workspace_admin(workspace_id)
    OR workspace_id IS NULL
  );

CREATE POLICY "Workspace admins can update agents"
  ON agents FOR UPDATE
  TO authenticated
  USING (
    is_workspace_admin(workspace_id)
    OR workspace_id IS NULL
  );

-- Background jobs policies
CREATE POLICY "Workspace admins can read background jobs"
  ON background_jobs FOR SELECT
  TO authenticated
  USING (
    is_workspace_admin(workspace_id)
    OR workspace_id IS NULL
  );

-- ============================================================================
-- FIRST USER WORKSPACE CREATION TRIGGER
-- ============================================================================
-- Automatically creates a workspace for the first user with SECURITY DEFINER

CREATE OR REPLACE FUNCTION create_workspace_for_first_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  workspace_count INTEGER;
  new_workspace_id TEXT;
  user_name TEXT;
BEGIN
  -- Check if this is the first user overall
  SELECT COUNT(*) INTO workspace_count FROM workspaces;

  IF workspace_count = 0 THEN
    -- Extract name from user metadata
    user_name := COALESCE(
      NEW.raw_user_meta_data->>'name',
      NEW.raw_user_meta_data->>'full_name',
      split_part(NEW.email, '@', 1)
    );

    -- Create workspace
    INSERT INTO workspaces (
      name,
      slug,
      created_by
    ) VALUES (
      user_name || '''s Workspace',
      'default',
      NEW.id
    ) RETURNING id INTO new_workspace_id;

    -- Add user as owner
    INSERT INTO workspace_members (
      workspace_id,
      user_id,
      role
    ) VALUES (
      new_workspace_id,
      NEW.id,
      'OWNER'
    );

    -- Update user metadata with ADMIN role and current workspace
    UPDATE auth.users
    SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
      'role', 'ADMIN',
      'current_workspace_id', new_workspace_id
    )
    WHERE id = NEW.id;

    RAISE NOTICE 'Auto-created workspace % for first user %', new_workspace_id, NEW.email;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION create_workspace_for_first_user() OWNER TO postgres;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_workspace_for_first_user();

COMMENT ON FUNCTION create_workspace_for_first_user() IS
'Automatically creates a workspace and makes the user an owner if they are the first user in the system. Uses SECURITY DEFINER with postgres owner to bypass RLS.';

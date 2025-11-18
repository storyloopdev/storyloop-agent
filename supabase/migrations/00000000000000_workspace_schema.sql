-- ============================================================================
-- ADNO Complete Workspace Schema Migration
-- Description: Complete database schema with workspace-based multi-tenancy
--
-- This migration establishes the complete schema from scratch, including:
-- - Enums for all domain types
-- - Workspace tables (workspaces, workspace_members, workspace_invitations)
-- - Application tables (candidates, votes, review_actions, etc.)
-- - Indexes for performance optimization
-- - Row Level Security (RLS) policies
-- - Helper functions for RLS and business logic
-- - Triggers for automation
-- ============================================================================

-- ============================================================================
-- ENUMS
-- ============================================================================

-- User role enum (global admin vs regular user)
CREATE TYPE user_role AS ENUM ('ADMIN', 'USER');

-- Workspace member role enum (workspace-level permissions)
CREATE TYPE workspace_role AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- Invitation status enum
CREATE TYPE invitation_status AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');

-- Field type enum (which field of a work item is being reviewed)
CREATE TYPE field_type AS ENUM ('TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA');

-- Candidate status enum (review lifecycle)
CREATE TYPE candidate_status AS ENUM ('PENDING', 'ACCEPTED', 'NEEDS_REVISION');

-- Vote resolution enum (binary clarity decision)
CREATE TYPE vote_resolution AS ENUM ('YES', 'NO');

-- Candidate kind enum (source of the candidate)
CREATE TYPE candidate_kind AS ENUM ('ADO_WORK_ITEM', 'AI_SUGGESTION', 'APPROVED_SUGGESTION');

-- Point event type enum (gamification event types)
CREATE TYPE point_event_type AS ENUM ('CLARITY_VOTE', 'SUGGESTION_APPROVED', 'FIRST_APPROVAL');

-- Background job type enum (async job categories)
CREATE TYPE background_job_type AS ENUM ('CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION');

-- Background job status enum (job lifecycle)
CREATE TYPE background_job_status AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- Agent status enum (worker health states)
CREATE TYPE agent_status AS ENUM ('IDLE', 'PROCESSING', 'OFFLINE');

-- Agent type enum (worker specializations)
CREATE TYPE agent_type AS ENUM ('CLARITY_SUGGESTION', 'ADO_SYNC', 'CONSENSUS_EVALUATION');

-- Sync status enum (ADO sync run results)
CREATE TYPE sync_status AS ENUM ('RUNNING', 'SUCCESS', 'FAILED');

-- ============================================================================
-- CORE WORKSPACE TABLES
-- ============================================================================

-- Workspaces table (top-level tenant isolation boundary)
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,

  -- Azure DevOps configuration (per workspace)
  -- Note: ado_organization refers to Azure DevOps organization name, not our workspace concept
  ado_organization TEXT,
  ado_project TEXT,
  ado_team TEXT,
  ado_pat_token_encrypted TEXT,
  ado_metadata_fields TEXT[] DEFAULT '{}',
  ado_last_sync_at TIMESTAMPTZ,
  ado_last_sync_item_count INTEGER,

  -- Clarity scoring configuration (Azure OpenAI per workspace)
  clarity_endpoint TEXT,
  clarity_deployment TEXT,
  clarity_api_key_encrypted TEXT,
  clarity_rules TEXT[] DEFAULT '{}',
  clarity_updated_at TIMESTAMPTZ,

  -- Leaderboard settings (per workspace)
  approval_threshold INTEGER NOT NULL DEFAULT 3,
  suggestion_points INTEGER NOT NULL DEFAULT 10,
  first_approval_bonus INTEGER NOT NULL DEFAULT 5,
  clarity_vote_points INTEGER NOT NULL DEFAULT 1,

  -- Onboarding tracking
  current_onboarding_step TEXT,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Workspace members table (user membership in workspaces)
CREATE TABLE workspace_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role workspace_role NOT NULL DEFAULT 'MEMBER',
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invited_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),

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

  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT check_expires_at_required CHECK (expires_at IS NOT NULL)
);

-- ============================================================================
-- APPLICATION TABLES (Workspace-Scoped)
-- ============================================================================

-- Candidates table (work items to be reviewed for clarity)
CREATE TABLE candidates (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  field field_type NOT NULL,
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
  ado_work_item_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (source_candidate_id) REFERENCES candidates(id) ON DELETE SET NULL,
  UNIQUE(workspace_id, ado_work_item_id)
);

-- Votes table (user clarity decisions)
CREATE TABLE votes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL,
  resolution vote_resolution NOT NULL,
  reviewer_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE(candidate_id, reviewer_id)
);

-- Review actions table (immutable audit trail of all reviews)
CREATE TABLE review_actions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL,
  reviewer_id UUID,
  resolution vote_resolution NOT NULL,
  clarity_score DOUBLE PRECISION,
  clarity_report JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Background jobs table (async job queue)
CREATE TABLE background_jobs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT REFERENCES workspaces(id) ON DELETE CASCADE,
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

-- Agents table (background worker registration and health tracking)
CREATE TABLE agents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT REFERENCES workspaces(id) ON DELETE CASCADE,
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

-- Sync runs table (ADO sync history per workspace)
CREATE TABLE sync_runs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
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
  duration_ms INTEGER
);

-- Point events table (gamification points tracking per user per workspace)
CREATE TABLE point_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  point_value INTEGER NOT NULL,
  event_type point_event_type NOT NULL,
  source_candidate_id TEXT,
  metadata JSONB,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
  FOREIGN KEY (source_candidate_id) REFERENCES candidates(id) ON DELETE SET NULL,
  UNIQUE(source_candidate_id, event_type, user_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Workspace indexes
CREATE INDEX idx_workspaces_slug ON workspaces(slug);
CREATE INDEX idx_workspaces_created_by ON workspaces(created_by);
CREATE INDEX idx_workspaces_onboarding_step ON workspaces(current_onboarding_step);

-- Workspace member indexes
CREATE INDEX idx_workspace_members_workspace_id ON workspace_members(workspace_id);
CREATE INDEX idx_workspace_members_user_id ON workspace_members(user_id);
CREATE INDEX idx_workspace_members_role ON workspace_members(workspace_id, role);

-- Workspace invitation indexes
CREATE UNIQUE INDEX idx_workspace_invitations_unique_pending
  ON workspace_invitations(workspace_id, email, status)
  WHERE status = 'PENDING';
CREATE INDEX idx_workspace_invitations_token ON workspace_invitations(token);
CREATE INDEX idx_workspace_invitations_email_status ON workspace_invitations(email, status);
CREATE INDEX idx_workspace_invitations_workspace_id_status ON workspace_invitations(workspace_id, status);
CREATE INDEX idx_workspace_invitations_accepted_by ON workspace_invitations(accepted_by);
CREATE INDEX idx_workspace_invitations_expires_at
  ON workspace_invitations(expires_at)
  WHERE status = 'PENDING';
CREATE INDEX idx_workspace_invitations_status_expires
  ON workspace_invitations(status, expires_at)
  WHERE status = 'PENDING';

-- Candidate indexes
CREATE INDEX idx_candidates_workspace_id ON candidates(workspace_id);
CREATE INDEX idx_candidates_ado_work_item_id ON candidates(ado_work_item_id);
CREATE INDEX idx_candidates_status_updated_at ON candidates(status, updated_at);
CREATE INDEX idx_candidates_source_candidate_id ON candidates(source_candidate_id);
CREATE INDEX idx_candidates_kind_status_updated_at ON candidates(kind, status, updated_at);
CREATE INDEX idx_candidates_workspace_status_updated
  ON candidates(workspace_id, status, updated_at);

-- Vote indexes
CREATE INDEX idx_votes_workspace_id ON votes(workspace_id);
CREATE INDEX idx_votes_candidate_id_created_at ON votes(candidate_id, created_at);
CREATE INDEX idx_votes_workspace_candidate
  ON votes(workspace_id, candidate_id);

-- Review action indexes
CREATE INDEX idx_review_actions_workspace_id ON review_actions(workspace_id);
CREATE INDEX idx_review_actions_candidate_id_recorded_at ON review_actions(candidate_id, recorded_at);

-- Background job indexes
CREATE INDEX idx_background_jobs_workspace_id ON background_jobs(workspace_id);
CREATE INDEX idx_background_jobs_status_run_at ON background_jobs(status, run_at);
CREATE INDEX idx_background_jobs_type_status ON background_jobs(type, status);
CREATE INDEX idx_background_jobs_locked_at ON background_jobs(locked_at);
CREATE INDEX idx_background_jobs_workspace_type_status
  ON background_jobs(workspace_id, type, status);

-- Agent indexes
CREATE INDEX idx_agents_workspace_id ON agents(workspace_id);
CREATE INDEX idx_agents_worker_id ON agents(worker_id);
CREATE INDEX idx_agents_type_status_last_heartbeat_at ON agents(type, status, last_heartbeat_at);
CREATE INDEX idx_agents_type_enabled ON agents(type, enabled);
CREATE INDEX idx_agents_workspace_type_status
  ON agents(workspace_id, type, status);

-- Sync run indexes
CREATE INDEX idx_sync_runs_workspace_id ON sync_runs(workspace_id);
CREATE INDEX idx_sync_runs_workspace_id_started_at ON sync_runs(workspace_id, started_at);

-- Point event indexes
CREATE INDEX idx_point_events_workspace_id ON point_events(workspace_id);
CREATE INDEX idx_point_events_user_id_awarded_at ON point_events(user_id, awarded_at);
CREATE INDEX idx_point_events_source_candidate_id_event_type_user_id ON point_events(source_candidate_id, event_type, user_id);
CREATE INDEX idx_point_events_awarded_at ON point_events(awarded_at);
CREATE INDEX idx_point_events_event_type_awarded_at ON point_events(event_type, awarded_at);

-- ============================================================================
-- RLS HELPER FUNCTIONS
-- ============================================================================

-- Function to check if user is admin (stored in auth.users.raw_user_meta_data)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT (raw_user_meta_data->>'role' = 'ADMIN')
    FROM auth.users
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION is_admin() IS
'Returns true if the current authenticated user has ADMIN role in their user metadata.';

-- Function to get user's workspace IDs (bypasses RLS to prevent recursion)
CREATE OR REPLACE FUNCTION get_user_workspace_ids()
RETURNS TABLE(workspace_id TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT wm.workspace_id
  FROM workspace_members wm
  WHERE wm.user_id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_workspace_ids() TO authenticated;

COMMENT ON FUNCTION get_user_workspace_ids() IS
'Returns workspace IDs for the current user. Uses SECURITY DEFINER to bypass RLS and prevent infinite recursion.';

-- Function to check if user has admin role in a workspace
CREATE OR REPLACE FUNCTION is_workspace_admin(ws_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  );
$$;

GRANT EXECUTE ON FUNCTION is_workspace_admin(TEXT) TO authenticated;

COMMENT ON FUNCTION is_workspace_admin(TEXT) IS
'Returns true if the current authenticated user is an OWNER or ADMIN of the specified workspace.';

-- Function to check if user is owner of a workspace
CREATE OR REPLACE FUNCTION is_workspace_owner(ws_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND role = 'OWNER'
  );
$$;

GRANT EXECUTE ON FUNCTION is_workspace_owner(TEXT) TO authenticated;

COMMENT ON FUNCTION is_workspace_owner(TEXT) IS
'Returns true if the current authenticated user is an OWNER of the specified workspace.';

-- Function to get a valid invitation (auto-expires if needed)
CREATE OR REPLACE FUNCTION get_valid_invitation(token_param TEXT)
RETURNS TABLE (
  id TEXT,
  workspace_id TEXT,
  email TEXT,
  role workspace_role,
  token TEXT,
  status invitation_status,
  invited_by UUID,
  invited_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  -- First, mark any expired invitations
  UPDATE workspace_invitations
  SET status = 'EXPIRED',
      updated_at = now()
  WHERE status = 'PENDING'
    AND expires_at < now()
    AND token = token_param;

  -- Then return the invitation
  RETURN QUERY
  SELECT i.*
  FROM workspace_invitations i
  WHERE i.token = token_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_valid_invitation(TEXT) IS
'Retrieves an invitation by token, automatically marking it as expired if past expiry date.';

-- Function to cleanup expired invitations (called periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_invitations()
RETURNS INTEGER AS $$
DECLARE
  expired_count INTEGER;
BEGIN
  UPDATE workspace_invitations
  SET status = 'EXPIRED',
      updated_at = now()
  WHERE status = 'PENDING'
    AND expires_at < now();

  GET DIAGNOSTICS expired_count = ROW_COUNT;

  RAISE NOTICE 'Marked % expired invitations', expired_count;

  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION cleanup_expired_invitations() IS
'Marks all expired pending invitations as EXPIRED. Returns count of expired invitations. Should be called periodically.';

-- ============================================================================
-- TRIGGER FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-create workspace for first user (OAuth support)
CREATE OR REPLACE FUNCTION create_workspace_for_first_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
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

COMMENT ON FUNCTION create_workspace_for_first_user() IS
'Automatically creates a workspace and makes the user an owner if they are the first user in the system. Supports OAuth users who bypass the registration form.';

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Updated_at triggers for all relevant tables
CREATE TRIGGER update_workspaces_updated_at
  BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspace_members_updated_at
  BEFORE UPDATE ON workspace_members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspace_invitations_updated_at
  BEFORE UPDATE ON workspace_invitations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_candidates_updated_at
  BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_background_jobs_updated_at
  BEFORE UPDATE ON background_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_agents_updated_at
  BEFORE UPDATE ON agents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-create workspace for first user (OAuth support)
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_workspace_for_first_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_events ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES: WORKSPACES
-- ============================================================================

-- Users can read workspaces they are members of
CREATE POLICY "Users can read their workspaces"
  ON workspaces FOR SELECT
  TO authenticated
  USING (id IN (SELECT get_user_workspace_ids()));

-- Authenticated users can create workspaces
CREATE POLICY "Authenticated users can create workspaces"
  ON workspaces FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

-- Workspace admins can update their workspaces
CREATE POLICY "Workspace admins can update workspaces"
  ON workspaces FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(id));

-- Workspace owners can delete their workspaces
CREATE POLICY "Workspace owners can delete workspaces"
  ON workspaces FOR DELETE
  TO authenticated
  USING (is_workspace_owner(id));

-- ============================================================================
-- RLS POLICIES: WORKSPACE MEMBERS
-- ============================================================================

-- Users can see their own memberships and memberships in their workspaces
CREATE POLICY "Users can read their workspace members"
  ON workspace_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR
    workspace_id IN (SELECT get_user_workspace_ids())
  );

-- Workspace admins can add members
CREATE POLICY "Workspace admins can add members"
  ON workspace_members FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_admin(workspace_id));

-- Workspace admins can update members
CREATE POLICY "Workspace admins can update members"
  ON workspace_members FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Workspace admins can remove members
CREATE POLICY "Workspace admins can remove members"
  ON workspace_members FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- ============================================================================
-- RLS POLICIES: WORKSPACE INVITATIONS
-- ============================================================================

-- Workspace admins can read invitations for their workspaces
CREATE POLICY "Workspace admins can read invitations"
  ON workspace_invitations FOR SELECT
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Anyone can read invitations by token (for acceptance page)
CREATE POLICY "Anyone can read invitations by token"
  ON workspace_invitations FOR SELECT
  TO authenticated
  USING (true);

-- Workspace admins can create invitations
CREATE POLICY "Workspace admins can create invitations"
  ON workspace_invitations FOR INSERT
  TO authenticated
  WITH CHECK (is_workspace_admin(workspace_id));

-- Invitees can update invitations (for acceptance)
CREATE POLICY "Invitees can accept invitations"
  ON workspace_invitations FOR UPDATE
  TO authenticated
  USING (email = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Workspace admins can update invitations (for revocation)
CREATE POLICY "Workspace admins can update invitations"
  ON workspace_invitations FOR UPDATE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Workspace admins can delete invitations
CREATE POLICY "Workspace admins can delete invitations"
  ON workspace_invitations FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- ============================================================================
-- RLS POLICIES: CANDIDATES
-- ============================================================================

-- Users can read candidates in their workspaces
CREATE POLICY "Users can read workspace candidates"
  ON candidates FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Users can create candidates in their workspaces
CREATE POLICY "Users can create workspace candidates"
  ON candidates FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- Users can update candidates in their workspaces
CREATE POLICY "Users can update workspace candidates"
  ON candidates FOR UPDATE
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Workspace admins can delete candidates
CREATE POLICY "Workspace admins can delete candidates"
  ON candidates FOR DELETE
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- ============================================================================
-- RLS POLICIES: VOTES
-- ============================================================================

-- Users can read votes in their workspaces
CREATE POLICY "Users can read workspace votes"
  ON votes FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Users can create votes in their workspaces
CREATE POLICY "Users can create workspace votes"
  ON votes FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- Users can only update their own votes
CREATE POLICY "Users can update their own votes"
  ON votes FOR UPDATE
  TO authenticated
  USING (reviewer_id = auth.uid());

-- Users can only delete their own votes
CREATE POLICY "Users can delete their own votes"
  ON votes FOR DELETE
  TO authenticated
  USING (reviewer_id = auth.uid());

-- ============================================================================
-- RLS POLICIES: REVIEW ACTIONS
-- ============================================================================

-- Users can read review actions in their workspaces
CREATE POLICY "Users can read workspace review actions"
  ON review_actions FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Users can create review actions in their workspaces (audit trail)
CREATE POLICY "Users can create workspace review actions"
  ON review_actions FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- No updates or deletes allowed (audit trail is immutable)

-- ============================================================================
-- RLS POLICIES: BACKGROUND JOBS
-- ============================================================================

-- Workspace admins can read background jobs for their workspaces
CREATE POLICY "Workspace admins can read background jobs"
  ON background_jobs FOR SELECT
  TO authenticated
  USING (
    is_workspace_admin(workspace_id)
    OR workspace_id IS NULL
  );

-- Service role can manage all background jobs (workers)
CREATE POLICY "Service role can manage background jobs"
  ON background_jobs FOR ALL
  TO service_role
  USING (true);

-- ============================================================================
-- RLS POLICIES: AGENTS
-- ============================================================================

-- Workspace admins can read agents for their workspaces
CREATE POLICY "Workspace admins can read agents"
  ON agents FOR SELECT
  TO authenticated
  USING (
    is_workspace_admin(workspace_id)
    OR workspace_id IS NULL
  );

-- Workspace admins can update agents (enable/disable)
CREATE POLICY "Workspace admins can update agents"
  ON agents FOR UPDATE
  TO authenticated
  USING (
    is_workspace_admin(workspace_id)
    OR workspace_id IS NULL
  );

-- Service role can manage agents (workers register themselves)
CREATE POLICY "Service role can manage agents"
  ON agents FOR ALL
  TO service_role
  USING (true);

-- ============================================================================
-- RLS POLICIES: SYNC RUNS
-- ============================================================================

-- Workspace admins can read sync runs for their workspaces
CREATE POLICY "Workspace admins can read sync runs"
  ON sync_runs FOR SELECT
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- Service role can manage sync runs (workers)
CREATE POLICY "Service role can manage sync runs"
  ON sync_runs FOR ALL
  TO service_role
  USING (true);

-- ============================================================================
-- RLS POLICIES: POINT EVENTS
-- ============================================================================

-- Users can read point events in their workspaces (for leaderboard)
CREATE POLICY "Users can read workspace point events"
  ON point_events FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Service role can create point events (awarded by system)
CREATE POLICY "Service role can create point events"
  ON point_events FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No updates or deletes allowed (point history is immutable)

-- ============================================================================
-- PERMISSIONS
-- ============================================================================

-- Grant execute permissions on helper functions
GRANT EXECUTE ON FUNCTION is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_workspace_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION is_workspace_admin(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION is_workspace_owner(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_valid_invitation(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_invitations() TO authenticated;

-- ============================================================================
-- INITIAL DATA CLEANUP
-- ============================================================================

-- Mark any existing expired invitations on schema creation
UPDATE workspace_invitations
SET status = 'EXPIRED',
    updated_at = now()
WHERE status = 'PENDING'
  AND expires_at < now();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE workspaces IS 'Top-level tenant isolation boundary. Each workspace has its own ADO config, clarity settings, and leaderboard settings.';
COMMENT ON TABLE workspace_members IS 'User membership in workspaces with role-based permissions (OWNER, ADMIN, MEMBER).';
COMMENT ON TABLE workspace_invitations IS 'Token-based invitation system with 7-day expiry and single-use acceptance.';
COMMENT ON TABLE candidates IS 'Work items to be reviewed for clarity. Each candidate has a field (TITLE, DESCRIPTION, ACCEPTANCE_CRITERIA) being evaluated.';
COMMENT ON TABLE votes IS 'User clarity decisions (YES/NO) on candidates. One vote per user per candidate.';
COMMENT ON TABLE review_actions IS 'Immutable audit trail of all review actions across all workspaces.';
COMMENT ON TABLE background_jobs IS 'Async job queue for background processing (ADO sync, AI suggestions, consensus evaluation).';
COMMENT ON TABLE agents IS 'Background worker registration and health tracking. Workers poll this table for config updates.';
COMMENT ON TABLE sync_runs IS 'History of ADO sync operations per workspace with statistics and error tracking.';
COMMENT ON TABLE point_events IS 'Gamification points tracking per user per workspace. Events are immutable once awarded.';

COMMENT ON COLUMN workspaces.ado_organization IS 'Azure DevOps organization name (NOT related to our workspace concept).';
COMMENT ON COLUMN workspaces.current_onboarding_step IS 'Tracks the current step in the onboarding wizard. NULL means onboarding is complete.';
COMMENT ON COLUMN candidates.field IS 'Which field of the work item is being reviewed (TITLE, DESCRIPTION, ACCEPTANCE_CRITERIA).';
COMMENT ON COLUMN candidates.kind IS 'Source of the candidate: ADO_WORK_ITEM (synced), AI_SUGGESTION (generated), APPROVED_SUGGESTION (accepted by team).';
COMMENT ON COLUMN point_events.point_value IS 'Point value for this event. Can be negative for penalties.';

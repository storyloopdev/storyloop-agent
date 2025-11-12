-- ============================================================================
-- Migration: Add Organizations and Multi-Tenancy Foundation
-- Description: Creates organizations, organization_members, and invitations tables
-- ============================================================================

-- Create organization role enum
CREATE TYPE organization_role AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- Create invitation status enum
CREATE TYPE invitation_status AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');

-- ============================================================================
-- ORGANIZATIONS TABLE
-- ============================================================================

CREATE TABLE organizations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,

  -- ADO configuration (moved from settings table)
  ado_organization TEXT,
  ado_project TEXT,
  ado_team TEXT,
  ado_pat_token_encrypted TEXT,
  ado_metadata_fields TEXT[] DEFAULT '{}',
  ado_last_sync_at TIMESTAMPTZ,
  ado_last_sync_item_count INTEGER,

  -- Clarity configuration
  clarity_endpoint TEXT,
  clarity_deployment TEXT,
  clarity_api_key_encrypted TEXT,
  clarity_rules TEXT[] DEFAULT '{}',
  clarity_updated_at TIMESTAMPTZ,

  -- Leaderboard settings
  approval_threshold INTEGER NOT NULL DEFAULT 3,
  suggestion_points INTEGER NOT NULL DEFAULT 10,
  first_approval_bonus INTEGER NOT NULL DEFAULT 5,
  clarity_vote_points INTEGER NOT NULL DEFAULT 1,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_created_by ON organizations(created_by);

-- ============================================================================
-- ORGANIZATION MEMBERS TABLE
-- ============================================================================

CREATE TABLE organization_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role organization_role NOT NULL DEFAULT 'MEMBER',
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invited_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(organization_id, user_id)
);

CREATE INDEX idx_organization_members_org_id ON organization_members(organization_id);
CREATE INDEX idx_organization_members_user_id ON organization_members(user_id);
CREATE INDEX idx_organization_members_role ON organization_members(organization_id, role);

-- ============================================================================
-- INVITATIONS TABLE
-- ============================================================================

CREATE TABLE invitations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role organization_role NOT NULL DEFAULT 'MEMBER',
  token TEXT UNIQUE NOT NULL,
  status invitation_status NOT NULL DEFAULT 'PENDING',

  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent duplicate pending invites for same email in same org
CREATE UNIQUE INDEX idx_invitations_unique_pending
  ON invitations(organization_id, email, status)
  WHERE status = 'PENDING';

CREATE INDEX idx_invitations_token ON invitations(token);
CREATE INDEX idx_invitations_email_status ON invitations(email, status);
CREATE INDEX idx_invitations_org_id_status ON invitations(organization_id, status);

-- ============================================================================
-- TRIGGERS FOR updated_at
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organization_members_updated_at
  BEFORE UPDATE ON organization_members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invitations_updated_at
  BEFORE UPDATE ON invitations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- Note: Policies will be added in a later migration after data migration
-- ============================================================================
-- Migration: Add organization_id to Tenant-Scoped Tables
-- Description: Adds organization_id foreign key to all tables that should be scoped to organizations
-- ============================================================================

-- Add organization_id to all tenant-scoped tables
-- Note: Initially NULL to allow data migration, will be made NOT NULL in later migration

ALTER TABLE candidates
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE votes
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE review_actions
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE background_jobs
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE agents
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE sync_runs
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE point_events
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

-- Create indexes for performance (critical for RLS policies)
CREATE INDEX idx_candidates_organization_id ON candidates(organization_id);
CREATE INDEX idx_votes_organization_id ON votes(organization_id);
CREATE INDEX idx_review_actions_organization_id ON review_actions(organization_id);
CREATE INDEX idx_background_jobs_organization_id ON background_jobs(organization_id);
CREATE INDEX idx_agents_organization_id ON agents(organization_id);
CREATE INDEX idx_sync_runs_organization_id ON sync_runs(organization_id);
CREATE INDEX idx_point_events_organization_id ON point_events(organization_id);

-- Composite indexes for common queries
CREATE INDEX idx_candidates_org_status_updated
  ON candidates(organization_id, status, updated_at);

CREATE INDEX idx_votes_org_candidate
  ON votes(organization_id, candidate_id);

CREATE INDEX idx_background_jobs_org_type_status
  ON background_jobs(organization_id, type, status);

CREATE INDEX idx_agents_org_type_status
  ON agents(organization_id, agent_type, status);

-- Note: settings table will be dropped in favor of organization config columns
-- ============================================================================
-- Migration: Migrate Existing Data to Default Organization
-- Description: Creates default organization and backfills organization_id for all existing records
-- ============================================================================

DO $$
DECLARE
  default_org_id TEXT;
  first_admin_id UUID;
  settings_row RECORD;
BEGIN
  -- Find first admin user (if exists)
  SELECT id INTO first_admin_id
  FROM auth.users
  WHERE raw_user_meta_data->>'role' = 'ADMIN'
  ORDER BY created_at ASC
  LIMIT 1;

  -- If no admin, try to find any user
  IF first_admin_id IS NULL THEN
    SELECT id INTO first_admin_id
    FROM auth.users
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  -- Check if settings table exists and has data
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'settings') THEN
    -- Get existing settings
    SELECT * INTO settings_row FROM settings LIMIT 1;

    -- Create default organization with settings data
    INSERT INTO organizations (
      id,
      name,
      slug,
      created_by,
      ado_organization,
      ado_project,
      ado_team,
      ado_pat_token_encrypted,
      ado_metadata_fields,
      ado_last_sync_at,
      ado_last_sync_item_count,
      clarity_endpoint,
      clarity_deployment,
      clarity_api_key_encrypted,
      clarity_rules,
      clarity_updated_at,
      approval_threshold,
      suggestion_points,
      first_approval_bonus,
      clarity_vote_points
    )
    SELECT
      gen_random_uuid()::TEXT,
      'Default Organization',
      'default',
      first_admin_id,
      settings_row.organization,
      settings_row.project,
      settings_row.team,
      settings_row.pat_token_encrypted,
      settings_row.metadata_fields,
      settings_row.last_sync_at,
      settings_row.last_sync_item_count,
      settings_row.clarity_endpoint,
      settings_row.clarity_deployment,
      settings_row.clarity_api_key_encrypted,
      settings_row.clarity_rules,
      settings_row.clarity_updated_at,
      COALESCE(settings_row.approval_threshold, 3),
      COALESCE(settings_row.suggestion_points, 10),
      COALESCE(settings_row.first_approval_bonus, 5),
      COALESCE(settings_row.clarity_vote_points, 1)
    RETURNING id INTO default_org_id;

    RAISE NOTICE 'Created default organization with settings: %', default_org_id;
  ELSE
    -- No settings table, create org with defaults
    INSERT INTO organizations (name, slug, created_by)
    VALUES ('Default Organization', 'default', first_admin_id)
    RETURNING id INTO default_org_id;

    RAISE NOTICE 'Created default organization with defaults: %', default_org_id;
  END IF;

  -- Add all existing users as members of default org
  INSERT INTO organization_members (organization_id, user_id, role)
  SELECT
    default_org_id,
    id,
    CASE
      WHEN raw_user_meta_data->>'role' = 'ADMIN' THEN 'OWNER'::organization_role
      ELSE 'MEMBER'::organization_role
    END
  FROM auth.users
  ON CONFLICT (organization_id, user_id) DO NOTHING;

  RAISE NOTICE 'Added % users to default organization', (SELECT COUNT(*) FROM auth.users);

  -- Update all existing records with default organization
  UPDATE candidates SET organization_id = default_org_id WHERE organization_id IS NULL;
  UPDATE votes SET organization_id = default_org_id WHERE organization_id IS NULL;
  UPDATE review_actions SET organization_id = default_org_id WHERE organization_id IS NULL;
  UPDATE background_jobs SET organization_id = default_org_id WHERE organization_id IS NULL;
  UPDATE agents SET organization_id = default_org_id WHERE organization_id IS NULL;
  UPDATE sync_runs SET organization_id = default_org_id WHERE organization_id IS NULL;
  UPDATE point_events SET organization_id = default_org_id WHERE organization_id IS NULL;

  RAISE NOTICE 'Backfilled organization_id for all existing records';

  -- Update all users' metadata with current_organization_id
  UPDATE auth.users
  SET raw_user_meta_data =
    COALESCE(raw_user_meta_data, '{}'::jsonb) ||
    jsonb_build_object('current_organization_id', default_org_id);

  RAISE NOTICE 'Updated user metadata with current_organization_id';

END $$;

-- Make organization_id NOT NULL after migration
ALTER TABLE candidates ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE votes ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE review_actions ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE background_jobs ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE agents ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE sync_runs ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE point_events ALTER COLUMN organization_id SET NOT NULL;

-- Drop old settings table now that data is migrated
DROP TABLE IF EXISTS settings;

RAISE NOTICE 'Migration complete! All data migrated to default organization.';
-- ============================================================================
-- Migration: Update RLS Policies for Multi-Tenancy
-- Description: Implements organization-scoped RLS policies for all tables
-- ============================================================================

-- ============================================================================
-- ORGANIZATIONS TABLE RLS
-- ============================================================================

-- Users can read organizations they're members of
CREATE POLICY "Users can read their organizations"
ON organizations FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Anyone authenticated can create an organization
CREATE POLICY "Authenticated users can create organizations"
ON organizations FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = created_by);

-- Users can update organizations where they're OWNER or ADMIN
CREATE POLICY "Org admins can update organizations"
ON organizations FOR UPDATE
TO authenticated
USING (
  id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- Only OWNERS can delete organizations
CREATE POLICY "Org owners can delete organizations"
ON organizations FOR DELETE
TO authenticated
USING (
  id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role = 'OWNER'
  )
);

-- ============================================================================
-- ORGANIZATION MEMBERS TABLE RLS
-- ============================================================================

-- Users can read members of their organizations
CREATE POLICY "Users can read their org members"
ON organization_members FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Admins can add members
CREATE POLICY "Org admins can add members"
ON organization_members FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- Admins can update members (change roles)
CREATE POLICY "Org admins can update members"
ON organization_members FOR UPDATE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- Admins can remove members
CREATE POLICY "Org admins can remove members"
ON organization_members FOR DELETE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- ============================================================================
-- INVITATIONS TABLE RLS
-- ============================================================================

-- Users can read invitations for their organizations
CREATE POLICY "Users can read their org invitations"
ON invitations FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Admins can create invitations
CREATE POLICY "Org admins can create invitations"
ON invitations FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- Admins can update invitations (cancel, etc.)
CREATE POLICY "Org admins can update invitations"
ON invitations FOR UPDATE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- Admins can delete invitations
CREATE POLICY "Org admins can delete invitations"
ON invitations FOR DELETE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- ============================================================================
-- CANDIDATES TABLE RLS
-- ============================================================================

-- Users can read candidates from their organizations
CREATE POLICY "Users can read their org candidates"
ON candidates FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Users can create candidates in their organizations (typically via sync)
CREATE POLICY "Users can create candidates in their orgs"
ON candidates FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Users can update candidates in their organizations
CREATE POLICY "Users can update their org candidates"
ON candidates FOR UPDATE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Admins can delete candidates
CREATE POLICY "Org admins can delete candidates"
ON candidates FOR DELETE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- ============================================================================
-- VOTES TABLE RLS
-- ============================================================================

CREATE POLICY "Users can read their org votes"
ON votes FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create votes in their orgs"
ON votes FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own votes"
ON votes FOR UPDATE
TO authenticated
USING (
  reviewer_id = auth.uid() AND
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete their own votes"
ON votes FOR DELETE
TO authenticated
USING (
  reviewer_id = auth.uid() AND
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- ============================================================================
-- REVIEW ACTIONS TABLE RLS
-- ============================================================================

CREATE POLICY "Users can read their org review actions"
ON review_actions FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create review actions in their orgs"
ON review_actions FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Review actions are immutable (no UPDATE or DELETE policies)

-- ============================================================================
-- BACKGROUND JOBS TABLE RLS
-- ============================================================================

CREATE POLICY "Users can read their org background jobs"
ON background_jobs FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create background jobs in their orgs"
ON background_jobs FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their org background jobs"
ON background_jobs FOR UPDATE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Org admins can delete background jobs"
ON background_jobs FOR DELETE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- ============================================================================
-- AGENTS TABLE RLS
-- ============================================================================

CREATE POLICY "Users can read their org agents"
ON agents FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create agents in their orgs"
ON agents FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their org agents"
ON agents FOR UPDATE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Org admins can delete agents"
ON agents FOR DELETE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- ============================================================================
-- SYNC RUNS TABLE RLS
-- ============================================================================

CREATE POLICY "Users can read their org sync runs"
ON sync_runs FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create sync runs in their orgs"
ON sync_runs FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their org sync runs"
ON sync_runs FOR UPDATE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Org admins can delete sync runs"
ON sync_runs FOR DELETE
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  )
);

-- ============================================================================
-- POINT EVENTS TABLE RLS
-- ============================================================================

CREATE POLICY "Users can read their org point events"
ON point_events FOR SELECT
TO authenticated
USING (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create point events in their orgs"
ON point_events FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT organization_id
    FROM organization_members
    WHERE user_id = auth.uid()
  )
);

-- Point events are immutable (no UPDATE or DELETE policies)
-- ============================================================================
-- Migration: Add RLS Helper Functions and Triggers
-- Description: Optimizes RLS policies with helper functions and adds auto-org-creation for OAuth
-- ============================================================================

-- ============================================================================
-- HELPER FUNCTION FOR RLS (Performance Optimization)
-- ============================================================================

-- Returns set of organization IDs that the current user is a member of
-- This function is STABLE and SECURITY DEFINER for performance
CREATE OR REPLACE FUNCTION user_organizations()
RETURNS SETOF TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT organization_id
  FROM organization_members
  WHERE user_id = auth.uid();
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION user_organizations() TO authenticated;

COMMENT ON FUNCTION user_organizations() IS
'Returns the set of organization IDs that the current authenticated user is a member of. Used by RLS policies for efficient organization filtering.';

-- ============================================================================
-- AUTO-CREATE ORGANIZATION FOR FIRST USER (OAuth Support)
-- ============================================================================

-- Function to auto-create organization for first user
-- This handles the "first user becomes owner" pattern for OAuth users
CREATE OR REPLACE FUNCTION create_org_for_first_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  org_count INTEGER;
  new_org_id TEXT;
  user_name TEXT;
BEGIN
  -- Check if this is the first user overall
  SELECT COUNT(*) INTO org_count FROM organizations;

  IF org_count = 0 THEN
    -- Extract name from user metadata
    user_name := COALESCE(
      NEW.raw_user_meta_data->>'name',
      NEW.raw_user_meta_data->>'full_name',
      split_part(NEW.email, '@', 1)
    );

    -- Create organization
    INSERT INTO organizations (
      name,
      slug,
      created_by
    ) VALUES (
      user_name || '''s Organization',
      'default',
      NEW.id
    ) RETURNING id INTO new_org_id;

    -- Add user as owner
    INSERT INTO organization_members (
      organization_id,
      user_id,
      role
    ) VALUES (
      new_org_id,
      NEW.id,
      'OWNER'
    );

    -- Update user metadata with ADMIN role and current org
    UPDATE auth.users
    SET raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
      'role', 'ADMIN',
      'current_organization_id', new_org_id
    )
    WHERE id = NEW.id;

    RAISE NOTICE 'Auto-created organization % for first user %', new_org_id, NEW.email;
  END IF;

  RETURN NEW;
END;
$$;

-- Trigger on auth.users insert (fires after user is created)
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION create_org_for_first_user();

COMMENT ON FUNCTION create_org_for_first_user() IS
'Automatically creates an organization and makes the user an owner if they are the first user in the system. Supports OAuth users who bypass the registration form.';

-- ============================================================================
-- FUNCTION TO CHECK IF USER IS ORG ADMIN
-- ============================================================================

-- Helper function to check if user has admin role in an organization
CREATE OR REPLACE FUNCTION is_org_admin(org_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM organization_members
    WHERE organization_id = org_id
      AND user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  );
$$;

GRANT EXECUTE ON FUNCTION is_org_admin(TEXT) TO authenticated;

COMMENT ON FUNCTION is_org_admin(TEXT) IS
'Returns true if the current authenticated user is an OWNER or ADMIN of the specified organization.';

-- ============================================================================
-- FUNCTION TO CHECK IF USER IS ORG OWNER
-- ============================================================================

-- Helper function to check if user is owner of an organization
CREATE OR REPLACE FUNCTION is_org_owner(org_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM organization_members
    WHERE organization_id = org_id
      AND user_id = auth.uid()
      AND role = 'OWNER'
  );
$$;

GRANT EXECUTE ON FUNCTION is_org_owner(TEXT) TO authenticated;

COMMENT ON FUNCTION is_org_owner(TEXT) IS
'Returns true if the current authenticated user is an OWNER of the specified organization.';

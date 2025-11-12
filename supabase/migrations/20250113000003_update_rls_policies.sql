-- ============================================================================
-- Migration: Update RLS Policies for Multi-Tenancy
-- Description: Implements organization-scoped RLS policies for all tables
-- ============================================================================

-- ============================================================================
-- DROP EXISTING POLICIES
-- ============================================================================

DROP POLICY IF EXISTS "Users can read their organizations" ON organizations;
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON organizations;
DROP POLICY IF EXISTS "Org admins can update organizations" ON organizations;
DROP POLICY IF EXISTS "Org owners can delete organizations" ON organizations;

DROP POLICY IF EXISTS "Users can read their org members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can update members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can remove members" ON organization_members;

DROP POLICY IF EXISTS "Users can read their org invitations" ON invitations;
DROP POLICY IF EXISTS "Org admins can create invitations" ON invitations;
DROP POLICY IF EXISTS "Org admins can update invitations" ON invitations;
DROP POLICY IF EXISTS "Org admins can delete invitations" ON invitations;

DROP POLICY IF EXISTS "Users can read their org candidates" ON candidates;
DROP POLICY IF EXISTS "Users can create candidates in their orgs" ON candidates;
DROP POLICY IF EXISTS "Users can update their org candidates" ON candidates;
DROP POLICY IF EXISTS "Org admins can delete candidates" ON candidates;

DROP POLICY IF EXISTS "Users can read their org votes" ON votes;
DROP POLICY IF EXISTS "Users can create votes in their orgs" ON votes;
DROP POLICY IF EXISTS "Users can update their own votes" ON votes;
DROP POLICY IF EXISTS "Users can delete their own votes" ON votes;

DROP POLICY IF EXISTS "Users can read their org review actions" ON review_actions;
DROP POLICY IF EXISTS "Users can create review actions in their orgs" ON review_actions;

DROP POLICY IF EXISTS "Users can read their org background jobs" ON background_jobs;
DROP POLICY IF EXISTS "Users can create background jobs in their orgs" ON background_jobs;
DROP POLICY IF EXISTS "Users can update their org background jobs" ON background_jobs;
DROP POLICY IF EXISTS "Org admins can delete background jobs" ON background_jobs;

DROP POLICY IF EXISTS "Users can read their org agents" ON agents;
DROP POLICY IF EXISTS "Users can create agents in their orgs" ON agents;
DROP POLICY IF EXISTS "Users can update their org agents" ON agents;
DROP POLICY IF EXISTS "Org admins can delete agents" ON agents;

DROP POLICY IF EXISTS "Users can read their org sync runs" ON sync_runs;
DROP POLICY IF EXISTS "Users can create sync runs in their orgs" ON sync_runs;
DROP POLICY IF EXISTS "Users can update their org sync runs" ON sync_runs;
DROP POLICY IF EXISTS "Org admins can delete sync runs" ON sync_runs;

DROP POLICY IF EXISTS "Users can read their org point events" ON point_events;
DROP POLICY IF EXISTS "Users can create point events in their orgs" ON point_events;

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

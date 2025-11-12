-- ============================================================================
-- Migration: Fix organization_members RLS Infinite Recursion
-- Description: Updates organization_members policies to avoid self-referencing queries
-- ============================================================================

-- Drop existing organization_members policies that cause recursion
DROP POLICY IF EXISTS "Users can read their org members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can add members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can update members" ON organization_members;
DROP POLICY IF EXISTS "Org admins can remove members" ON organization_members;

-- ============================================================================
-- HELPER FUNCTION: Get user's organization IDs (bypasses RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION get_user_org_ids()
RETURNS TABLE(organization_id TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT om.organization_id
  FROM organization_members om
  WHERE om.user_id = auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_org_ids() TO authenticated;

COMMENT ON FUNCTION get_user_org_ids() IS
'Returns organization IDs for the current user. Uses SECURITY DEFINER to bypass RLS and prevent infinite recursion.';

-- ============================================================================
-- FIXED ORGANIZATION MEMBERS TABLE RLS
-- ============================================================================

-- Users can see their own memberships and memberships in their organizations
CREATE POLICY "Users can read their org members"
ON organization_members FOR SELECT
TO authenticated
USING (
  -- Users can always see their own memberships
  user_id = auth.uid()
  OR
  -- Users can see members of organizations they belong to
  organization_id IN (SELECT get_user_org_ids())
);

-- Admins can add members to organizations where they are OWNER or ADMIN
CREATE POLICY "Org admins can add members"
ON organization_members FOR INSERT
TO authenticated
WITH CHECK (
  is_org_admin(organization_id)
);

-- Admins can update members in organizations where they are OWNER or ADMIN
CREATE POLICY "Org admins can update members"
ON organization_members FOR UPDATE
TO authenticated
USING (
  is_org_admin(organization_id)
);

-- Admins can remove members from organizations where they are OWNER or ADMIN
CREATE POLICY "Org admins can remove members"
ON organization_members FOR DELETE
TO authenticated
USING (
  is_org_admin(organization_id)
);

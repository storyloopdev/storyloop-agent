-- ============================================================================
-- Fix RLS Infinite Recursion in workspace_members
-- ============================================================================
-- Problem: The get_user_workspace_ids() function queries workspace_members,
-- which has RLS policies that call get_user_workspace_ids(), creating
-- infinite recursion.
--
-- Solution: Grant the function owner (postgres) bypass privileges and
-- ensure SECURITY DEFINER functions properly bypass RLS.
-- ============================================================================

-- Drop and recreate get_user_workspace_ids with proper RLS bypass
-- Use CASCADE to drop dependent policies (they'll be recreated in main migration)
DROP FUNCTION IF EXISTS get_user_workspace_ids() CASCADE;

CREATE OR REPLACE FUNCTION get_user_workspace_ids()
RETURNS TABLE(workspace_id TEXT)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  -- Direct query bypassing RLS (SECURITY DEFINER runs as function owner)
  SELECT wm.workspace_id
  FROM workspace_members wm
  WHERE wm.user_id = auth.uid();
$$;

-- Ensure function runs as superuser to bypass RLS
ALTER FUNCTION get_user_workspace_ids() OWNER TO postgres;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_user_workspace_ids() TO authenticated;

COMMENT ON FUNCTION get_user_workspace_ids() IS
'Returns workspace IDs for the current user. Uses SECURITY DEFINER with postgres owner to bypass RLS and prevent infinite recursion.';

-- Similarly fix is_workspace_admin to ensure it bypasses RLS
DROP FUNCTION IF EXISTS is_workspace_admin(TEXT) CASCADE;

CREATE OR REPLACE FUNCTION is_workspace_admin(ws_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND role IN ('OWNER', 'ADMIN')
  );
$$;

ALTER FUNCTION is_workspace_admin(TEXT) OWNER TO postgres;
GRANT EXECUTE ON FUNCTION is_workspace_admin(TEXT) TO authenticated;

COMMENT ON FUNCTION is_workspace_admin(TEXT) IS
'Returns true if the current authenticated user is an OWNER or ADMIN of the specified workspace. Uses SECURITY DEFINER with postgres owner to bypass RLS.';

-- Fix is_workspace_owner similarly
DROP FUNCTION IF EXISTS is_workspace_owner(TEXT) CASCADE;

CREATE OR REPLACE FUNCTION is_workspace_owner(ws_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM workspace_members
    WHERE workspace_id = ws_id
      AND user_id = auth.uid()
      AND role = 'OWNER'
  );
$$;

ALTER FUNCTION is_workspace_owner(TEXT) OWNER TO postgres;
GRANT EXECUTE ON FUNCTION is_workspace_owner(TEXT) TO authenticated;

COMMENT ON FUNCTION is_workspace_owner(TEXT) IS
'Returns true if the current authenticated user is an OWNER of the specified workspace. Uses SECURITY DEFINER with postgres owner to bypass RLS.';

-- ============================================================================
-- FIX TRIGGER FUNCTION FOR WORKSPACE CREATION
-- ============================================================================
-- The create_workspace_for_first_user trigger also needs to bypass RLS
-- when inserting into workspace_members

DROP FUNCTION IF EXISTS create_workspace_for_first_user() CASCADE;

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

-- ============================================================================
-- RECREATE RLS POLICIES (dropped by CASCADE)
-- ============================================================================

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

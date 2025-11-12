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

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

-- Drop foreign key constraint from sync_runs to settings before dropping settings table
ALTER TABLE sync_runs DROP CONSTRAINT IF EXISTS sync_runs_configuration_id_fkey;

-- Drop old settings table now that data is migrated
DROP TABLE IF EXISTS settings CASCADE;

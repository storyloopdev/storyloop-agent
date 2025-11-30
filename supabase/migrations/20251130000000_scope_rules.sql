-- ============================================================================
-- SCOPE RULES MIGRATION
-- ============================================================================
-- Upgrades scope configuration from single TEXT path to JSONB array of rules.
-- Each rule has a path and operator (EQUALS or UNDER), allowing users to
-- configure multiple area paths with different matching semantics.
--
-- Breaking change: Replaces ado_scope_path TEXT with ado_scope_rules JSONB

-- ============================================================================
-- VALIDATION FUNCTION (create before constraint)
-- ============================================================================

-- Function to validate scope rules configuration JSONB
CREATE OR REPLACE FUNCTION validate_scope_rules(rules JSONB)
RETURNS BOOLEAN AS $$
DECLARE
  rule_record JSONB;
  allowed_operators TEXT[] := ARRAY['EQUALS', 'UNDER'];
BEGIN
  -- NULL or empty array is valid (no scope rules configured)
  IF rules IS NULL OR jsonb_array_length(rules) = 0 THEN
    RETURN TRUE;
  END IF;

  -- Validate each rule object
  FOR rule_record IN SELECT * FROM jsonb_array_elements(rules)
  LOOP
    -- Check required fields exist
    IF rule_record->>'id' IS NULL
       OR rule_record->>'path' IS NULL
       OR rule_record->>'operator' IS NULL THEN
      RETURN FALSE;
    END IF;

    -- Check path is not empty
    IF LENGTH(TRIM(rule_record->>'path')) = 0 THEN
      RETURN FALSE;
    END IF;

    -- Check operator is allowed
    IF NOT (rule_record->>'operator' = ANY(allowed_operators)) THEN
      RETURN FALSE;
    END IF;
  END LOOP;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION validate_scope_rules(JSONB) IS
'Validates scope rules configuration array. Checks: required properties (id, path, operator), non-empty path, allowed operators (EQUALS, UNDER).';

-- ============================================================================
-- SCHEMA CHANGES
-- ============================================================================

-- Add new scope rules column
ALTER TABLE workspaces
ADD COLUMN IF NOT EXISTS ado_scope_rules JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN workspaces.ado_scope_rules IS
'Array of scope rule configurations. Each object: {id: string, path: string, operator: "EQUALS"|"UNDER"}. EQUALS matches exact path, UNDER includes all child paths.';

-- ============================================================================
-- DATA MIGRATION
-- ============================================================================

-- Migrate existing ado_scope_path to ado_scope_rules (with UNDER operator for backwards compatibility)
UPDATE workspaces
SET ado_scope_rules = jsonb_build_array(
  jsonb_build_object(
    'id', 'migrated_' || gen_random_uuid()::text,
    'path', ado_scope_path,
    'operator', 'UNDER'
  )
)
WHERE ado_scope_path IS NOT NULL AND TRIM(ado_scope_path) != '';

-- ============================================================================
-- CONSTRAINTS
-- ============================================================================

-- Add check constraint to validate scope rules configuration
ALTER TABLE workspaces
ADD CONSTRAINT check_scope_rules_valid
CHECK (validate_scope_rules(ado_scope_rules));

-- ============================================================================
-- CLEANUP OLD COLUMN
-- ============================================================================

-- Drop the old TEXT column now that data is migrated
ALTER TABLE workspaces
DROP COLUMN IF EXISTS ado_scope_path;

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT EXECUTE ON FUNCTION validate_scope_rules(JSONB) TO authenticated;

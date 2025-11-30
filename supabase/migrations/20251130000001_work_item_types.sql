-- ============================================================================
-- WORK ITEM TYPES CONFIGURATION MIGRATION
-- ============================================================================
-- Adds configurable work item type filtering. Users can select which ADO
-- work item types to include during sync (e.g., User Story, Bug, Task).
--
-- Default: ['User Story'] for backwards compatibility with existing behavior.

-- ============================================================================
-- VALIDATION FUNCTION
-- ============================================================================

-- Function to validate work item type rules configuration JSONB
CREATE OR REPLACE FUNCTION validate_work_item_type_rules(rules JSONB)
RETURNS BOOLEAN AS $$
DECLARE
  rule_record JSONB;
BEGIN
  -- NULL or empty array is valid (will use default behavior)
  IF rules IS NULL OR jsonb_array_length(rules) = 0 THEN
    RETURN TRUE;
  END IF;

  -- Validate each rule object
  FOR rule_record IN SELECT * FROM jsonb_array_elements(rules)
  LOOP
    -- Check required fields exist
    IF rule_record->>'id' IS NULL
       OR rule_record->>'name' IS NULL THEN
      RETURN FALSE;
    END IF;

    -- Check name is not empty
    IF LENGTH(TRIM(rule_record->>'name')) = 0 THEN
      RETURN FALSE;
    END IF;
  END LOOP;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION validate_work_item_type_rules(JSONB) IS
'Validates work item type rules configuration array. Checks: required properties (id, name), non-empty name.';

-- ============================================================================
-- SCHEMA CHANGES
-- ============================================================================

-- Add work item type rules column
ALTER TABLE workspaces
ADD COLUMN IF NOT EXISTS ado_work_item_type_rules JSONB DEFAULT '[{"id": "default_user_story", "name": "User Story"}]'::jsonb;

COMMENT ON COLUMN workspaces.ado_work_item_type_rules IS
'Array of work item type rule configurations. Each object: {id: string, name: string}. Determines which ADO work item types are included during sync.';

-- ============================================================================
-- CONSTRAINTS
-- ============================================================================

-- Add check constraint to validate work item type rules configuration
ALTER TABLE workspaces
ADD CONSTRAINT check_work_item_type_rules_valid
CHECK (validate_work_item_type_rules(ado_work_item_type_rules));

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT EXECUTE ON FUNCTION validate_work_item_type_rules(JSONB) TO authenticated;

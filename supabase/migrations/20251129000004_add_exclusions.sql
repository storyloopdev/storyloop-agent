-- ============================================================================
-- EXCLUSIONS MIGRATION
-- ============================================================================
-- Adds support for workspace-configurable exclusions that filter candidates
-- during review. Exclusions are applied at review-time (not sync-time) to skip
-- candidates that don't meet quality criteria.

-- ============================================================================
-- SCHEMA CHANGES
-- ============================================================================

-- Add exclusions configuration to workspaces
-- Stores array of exclusion config objects
ALTER TABLE workspaces
ADD COLUMN IF NOT EXISTS ado_exclusions JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN workspaces.ado_exclusions IS
'Array of exclusion configurations. Each object: {id: string, type: "IS_EMPTY"|"IS_NOT_EMPTY"|"CONTAINS"|"DOES_NOT_CONTAIN", fieldId: string, enabled: boolean, params?: object}. No maximum limit.';

-- ============================================================================
-- VALIDATION FUNCTION
-- ============================================================================

-- Function to validate exclusion configuration JSONB
CREATE OR REPLACE FUNCTION validate_exclusions(exclusions JSONB)
RETURNS BOOLEAN AS $$
DECLARE
  exclusion_record JSONB;
  allowed_types TEXT[] := ARRAY['IS_EMPTY', 'IS_NOT_EMPTY', 'CONTAINS', 'DOES_NOT_CONTAIN'];
BEGIN
  -- Empty array is valid (no exclusions configured)
  IF exclusions IS NULL OR jsonb_array_length(exclusions) = 0 THEN
    RETURN TRUE;
  END IF;

  -- Validate each exclusion object
  FOR exclusion_record IN SELECT * FROM jsonb_array_elements(exclusions)
  LOOP
    -- Check required fields exist
    IF exclusion_record->>'id' IS NULL
       OR exclusion_record->>'type' IS NULL
       OR exclusion_record->>'fieldId' IS NULL
       OR exclusion_record->>'enabled' IS NULL THEN
      RETURN FALSE;
    END IF;

    -- Check type is allowed
    IF NOT (exclusion_record->>'type' = ANY(allowed_types)) THEN
      RETURN FALSE;
    END IF;

    -- Validate CONTAINS/DOES_NOT_CONTAIN params if present
    IF exclusion_record->>'type' IN ('CONTAINS', 'DOES_NOT_CONTAIN') THEN
      IF exclusion_record->'params' IS NULL
         OR exclusion_record->'params'->>'text' IS NULL THEN
        RETURN FALSE;
      END IF;
    END IF;
  END LOOP;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION validate_exclusions(JSONB) IS
'Validates exclusion configuration array. Checks: required properties (id, type, fieldId, enabled), allowed types (IS_EMPTY, IS_NOT_EMPTY, CONTAINS, DOES_NOT_CONTAIN), text param for CONTAINS/DOES_NOT_CONTAIN types.';

-- ============================================================================
-- CONSTRAINTS
-- ============================================================================

-- Add check constraint to validate exclusions configuration
ALTER TABLE workspaces
ADD CONSTRAINT check_exclusions_valid
CHECK (validate_exclusions(ado_exclusions));

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT EXECUTE ON FUNCTION validate_exclusions(JSONB) TO authenticated;

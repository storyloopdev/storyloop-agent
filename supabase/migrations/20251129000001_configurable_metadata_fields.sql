-- ============================================================================
-- CONFIGURABLE METADATA FIELDS MIGRATION
-- ============================================================================
-- Replaces the static TEXT[] metadata fields with a JSONB configuration array.
-- Admins can now search and select up to 5 metadata fields from Azure DevOps,
-- matching the Review Fields UX pattern.

-- ============================================================================
-- SCHEMA CHANGES
-- ============================================================================

-- Drop the legacy TEXT[] column and replace with JSONB
-- This is a clean break - existing workspaces will need to reconfigure
ALTER TABLE workspaces
DROP COLUMN IF EXISTS ado_metadata_fields;

ALTER TABLE workspaces
ADD COLUMN ado_metadata_fields JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN workspaces.ado_metadata_fields IS
'Array of metadata field configurations. Each object: {id: string, adoReferenceName: string, label: string, type: "integer"|"string"|"treePath"|"dateTime"|"identity"|"boolean"|"double", priority: number}. Max 5 fields.';

-- ============================================================================
-- VALIDATION FUNCTION
-- ============================================================================

-- Function to validate metadata field configuration JSONB
CREATE OR REPLACE FUNCTION validate_metadata_fields(fields JSONB)
RETURNS BOOLEAN AS $$
DECLARE
  field_record JSONB;
  field_count INTEGER := 0;
  allowed_types TEXT[] := ARRAY['integer', 'string', 'treePath', 'dateTime', 'identity', 'boolean', 'double'];
BEGIN
  -- Empty array is valid (no fields configured)
  IF fields IS NULL OR jsonb_array_length(fields) = 0 THEN
    RETURN TRUE;
  END IF;

  -- Check max 5 fields
  IF jsonb_array_length(fields) > 5 THEN
    RETURN FALSE;
  END IF;

  -- Validate each field object
  FOR field_record IN SELECT * FROM jsonb_array_elements(fields)
  LOOP
    -- Check required string fields exist
    IF field_record->>'id' IS NULL
       OR field_record->>'adoReferenceName' IS NULL
       OR field_record->>'label' IS NULL
       OR field_record->>'type' IS NULL THEN
      RETURN FALSE;
    END IF;

    -- Check type is allowed
    IF NOT (field_record->>'type' = ANY(allowed_types)) THEN
      RETURN FALSE;
    END IF;

    -- Check priority is a number between 1-5
    IF (field_record->>'priority')::INTEGER < 1
       OR (field_record->>'priority')::INTEGER > 5 THEN
      RETURN FALSE;
    END IF;

    field_count := field_count + 1;
  END LOOP;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION validate_metadata_fields(JSONB) IS
'Validates metadata field configuration array. Checks: max 5 fields, required properties, allowed types (integer/string/treePath/dateTime/identity/boolean/double), priority 1-5.';

-- ============================================================================
-- CONSTRAINTS
-- ============================================================================

-- Add check constraint to validate metadata fields configuration
ALTER TABLE workspaces
ADD CONSTRAINT check_metadata_fields_valid
CHECK (validate_metadata_fields(ado_metadata_fields));

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT EXECUTE ON FUNCTION validate_metadata_fields(JSONB) TO authenticated;

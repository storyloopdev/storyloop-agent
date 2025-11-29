-- ============================================================================
-- CONFIGURABLE REVIEW FIELDS MIGRATION
-- ============================================================================
-- Adds support for workspace-configurable review fields instead of hardcoded
-- TITLE, DESCRIPTION, ACCEPTANCE_CRITERIA. Admins can select up to 5 fields
-- from Azure DevOps for review rotation.

-- ============================================================================
-- SCHEMA CHANGES
-- ============================================================================

-- Add review fields configuration to workspaces
-- Stores array of {id, adoReferenceName, label, type, priority} objects
ALTER TABLE workspaces
ADD COLUMN IF NOT EXISTS ado_review_fields JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN workspaces.ado_review_fields IS
'Array of review field configurations. Each object: {id: string, adoReferenceName: string, label: string, type: "string"|"html"|"plainText", priority: number}. Max 5 fields.';

-- Add dynamic field support to candidates
-- These columns support the new configurable field system while maintaining
-- backwards compatibility with existing legacy field columns

-- Unique ID referencing the field config (e.g., "system_description")
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS dynamic_field_id TEXT;

-- Stores the actual content for review (converted to markdown)
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS field_content TEXT;

-- Display label for the field (e.g., "Description")
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS field_label TEXT;

COMMENT ON COLUMN candidates.dynamic_field_id IS
'References the field ID from workspace ado_review_fields config. NULL for legacy candidates using the field_type enum.';

COMMENT ON COLUMN candidates.field_content IS
'Stores the content for the active field, converted to markdown. Used by dynamic field system.';

COMMENT ON COLUMN candidates.field_label IS
'Display label for the field being reviewed. Populated from workspace config at sync time.';

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Index for filtering candidates by dynamic field
-- Partial index only includes rows with dynamic_field_id set (new system)
CREATE INDEX IF NOT EXISTS idx_candidates_dynamic_field_id
ON candidates(dynamic_field_id)
WHERE dynamic_field_id IS NOT NULL;

-- Composite index for efficient workspace + field filtering in review queue
CREATE INDEX IF NOT EXISTS idx_candidates_workspace_dynamic_field
ON candidates(workspace_id, dynamic_field_id, status)
WHERE dynamic_field_id IS NOT NULL;

-- ============================================================================
-- VALIDATION FUNCTION
-- ============================================================================

-- Function to validate review field configuration JSONB
CREATE OR REPLACE FUNCTION validate_review_fields(fields JSONB)
RETURNS BOOLEAN AS $$
DECLARE
  field_record JSONB;
  field_count INTEGER := 0;
  allowed_types TEXT[] := ARRAY['string', 'html', 'plainText'];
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

COMMENT ON FUNCTION validate_review_fields(JSONB) IS
'Validates review field configuration array. Checks: max 5 fields, required properties, allowed types (string/html/plainText), priority 1-5.';

-- ============================================================================
-- CONSTRAINTS
-- ============================================================================

-- Add check constraint to validate review fields configuration
ALTER TABLE workspaces
ADD CONSTRAINT check_review_fields_valid
CHECK (validate_review_fields(ado_review_fields));

-- ============================================================================
-- GRANTS
-- ============================================================================

GRANT EXECUTE ON FUNCTION validate_review_fields(JSONB) TO authenticated;

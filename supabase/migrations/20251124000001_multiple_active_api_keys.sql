-- Migration: Allow multiple active API keys per workspace
-- Purpose: Enable zero-downtime key rotation and improve key management UX

-- 1. Drop the unique constraint that limits to one active key per workspace
DROP INDEX IF EXISTS unique_active_agent_per_workspace;

-- 2. Make the name field required (set a default for existing null values first)
UPDATE agent_keys SET name = 'API Key ' || LEFT(key_prefix, 8) WHERE name IS NULL;
ALTER TABLE agent_keys ALTER COLUMN name SET NOT NULL;

-- 3. Add constraint for maximum number of keys per workspace
CREATE OR REPLACE FUNCTION check_agent_key_limits()
RETURNS TRIGGER AS $$
DECLARE
  total_count INTEGER;
  active_count INTEGER;
BEGIN
  -- Only check on INSERT or when enabling a key
  IF TG_OP = 'UPDATE' AND NEW.enabled = OLD.enabled THEN
    RETURN NEW;
  END IF;

  -- Count total keys for the workspace
  SELECT COUNT(*) INTO total_count
  FROM agent_keys
  WHERE workspace_id = NEW.workspace_id
    AND (TG_OP = 'INSERT' OR id != NEW.id);

  -- Check max 10 total keys
  IF TG_OP = 'INSERT' AND total_count >= 10 THEN
    RAISE EXCEPTION 'Maximum 10 API keys allowed per workspace';
  END IF;

  -- Count active keys if enabling
  IF NEW.enabled = true THEN
    SELECT COUNT(*) INTO active_count
    FROM agent_keys
    WHERE workspace_id = NEW.workspace_id
      AND enabled = true
      AND id != NEW.id;

    -- Check max 3 active keys
    IF active_count >= 3 THEN
      RAISE EXCEPTION 'Maximum 3 active API keys allowed per workspace';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to enforce limits
CREATE TRIGGER enforce_agent_key_limits
  BEFORE INSERT OR UPDATE ON agent_keys
  FOR EACH ROW
  EXECUTE FUNCTION check_agent_key_limits();

-- Add comment explaining the new behavior
COMMENT ON TABLE agent_keys IS
'API keys for agent authentication. Supports up to 3 active keys per workspace for zero-downtime rotation, with a maximum of 10 total keys per workspace.';
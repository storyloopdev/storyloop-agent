-- ============================================================================
-- REFACTOR OPENAI CONFIGURATION
-- ============================================================================
-- This migration moves suggestion_rules from workspaces table to
-- agent_configs.worker_settings JSONB to align with worker-based architecture.
--
-- Changes:
-- 1. Migrate existing suggestion_rules data to agent_configs.worker_settings
-- 2. Drop suggestion_rules and suggestion_updated_at columns from workspaces
--
-- Rationale:
-- - OpenAI credentials (endpoint, deployment, key) remain workspace-level
-- - Suggestion rules become worker-level configuration
-- - Aligns with agent management architecture
-- ============================================================================

-- ============================================================================
-- DATA MIGRATION: Move suggestion_rules to worker settings
-- ============================================================================

DO $$
DECLARE
  ws RECORD;
  current_config JSONB;
  updated_config JSONB;
  migrated_count INTEGER := 0;
BEGIN
  RAISE NOTICE 'Starting migration of suggestion_rules to worker_settings...';

  FOR ws IN
    SELECT w.id, w.name, w.suggestion_rules, ac.worker_settings
    FROM workspaces w
    LEFT JOIN agent_configs ac ON ac.workspace_id = w.id
    WHERE w.suggestion_rules IS NOT NULL
      AND array_length(w.suggestion_rules, 1) > 0
  LOOP
    -- Get current worker settings or initialize empty object
    current_config := COALESCE(ws.worker_settings, '{}'::jsonb);

    -- Add active_rules to suggestion worker settings
    -- Also ensure enabled is set to true (rules exist means feature was enabled)
    updated_config := jsonb_set(
      jsonb_set(
        current_config,
        '{suggestion,active_rules}',
        to_jsonb(ws.suggestion_rules)
      ),
      '{suggestion,enabled}',
      'true'::jsonb
    );

    -- Insert or update agent_configs with migrated rules
    INSERT INTO agent_configs (
      workspace_id,
      worker_settings,
      config_version,
      updated_at,
      created_at
    )
    VALUES (
      ws.id,
      updated_config,
      'v' || extract(epoch from now())::text,
      now(),
      now()
    )
    ON CONFLICT (workspace_id) DO UPDATE
    SET
      worker_settings = updated_config,
      updated_at = now();

    migrated_count := migrated_count + 1;
    RAISE NOTICE 'Migrated rules for workspace: % (%) - % rules',
      ws.name, ws.id, array_length(ws.suggestion_rules, 1);
  END LOOP;

  RAISE NOTICE 'Migration complete: % workspace(s) migrated', migrated_count;
END $$;

-- ============================================================================
-- SCHEMA CHANGES: Drop old columns
-- ============================================================================

-- Drop suggestion_rules column (data migrated above)
ALTER TABLE workspaces DROP COLUMN IF EXISTS suggestion_rules;

-- Drop suggestion_updated_at column (no longer needed)
ALTER TABLE workspaces DROP COLUMN IF EXISTS suggestion_updated_at;

-- ============================================================================
-- VERIFICATION QUERY (commented out - run manually if needed)
-- ============================================================================
/*
SELECT
  w.id,
  w.name,
  w.suggestion_endpoint IS NOT NULL as has_openai_config,
  ac.worker_settings->'suggestion'->'enabled' as suggestion_enabled,
  ac.worker_settings->'suggestion'->'active_rules' as active_rules,
  jsonb_array_length(ac.worker_settings->'suggestion'->'active_rules') as rule_count
FROM workspaces w
LEFT JOIN agent_configs ac ON ac.workspace_id = w.id
WHERE w.suggestion_endpoint IS NOT NULL
ORDER BY w.name;
*/

-- Rename worker types:
--   ado_sync → fetcher
--   clarity_suggestion → suggestion
--   consensus_evaluation → apply
-- This migration updates all occurrences of the old worker type names

-- Step 1: Update existing data in agent_tasks table
UPDATE agent_tasks
SET task_type = 'fetcher'
WHERE task_type = 'ado_sync';

UPDATE agent_tasks
SET task_type = 'suggestion'
WHERE task_type = 'clarity_suggestion';

UPDATE agent_tasks
SET task_type = 'apply'
WHERE task_type = 'consensus_evaluation';

-- Step 2: Update existing data in agent_configs table
UPDATE agent_configs
SET enabled_task_types = array_replace(enabled_task_types, 'ado_sync', 'fetcher');

UPDATE agent_configs
SET enabled_task_types = array_replace(enabled_task_types, 'clarity_suggestion', 'suggestion');

UPDATE agent_configs
SET enabled_task_types = array_replace(enabled_task_types, 'consensus_evaluation', 'apply');

-- Step 3: Update CHECK constraint on agent_tasks.task_type
ALTER TABLE agent_tasks DROP CONSTRAINT IF EXISTS agent_tasks_task_type_check;

ALTER TABLE agent_tasks ADD CONSTRAINT agent_tasks_task_type_check
  CHECK (task_type IN ('fetcher', 'suggestion', 'apply'));

-- Step 4: Update default value for agent_configs.enabled_task_types
ALTER TABLE agent_configs
  ALTER COLUMN enabled_task_types SET DEFAULT ARRAY['fetcher', 'suggestion', 'apply'];

-- Note: Background jobs table uses TEXT type without constraints, so no schema changes needed there
-- The application code will handle the new values

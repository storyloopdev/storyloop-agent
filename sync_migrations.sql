-- Step 1: Apply the agent constraint fix
-- Drop the problematic constraint that prevents multiple disabled agents
ALTER TABLE agent_keys DROP CONSTRAINT IF EXISTS unique_active_agent_per_workspace;

-- Create a partial unique index that only applies when enabled=true
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_agent_per_workspace
ON agent_keys(workspace_id)
WHERE enabled = true;

-- Step 2: Mark the migration as applied in schema_migrations table
-- This tells Supabase CLI that migration 20251120000001 has been applied
INSERT INTO supabase_migrations.schema_migrations (version, name, statements)
VALUES (
  '20251120000001',
  '20251120000001_fix_agent_unique_constraint',
  ARRAY[
    'ALTER TABLE agent_keys DROP CONSTRAINT IF EXISTS unique_active_agent_per_workspace',
    'CREATE UNIQUE INDEX IF NOT EXISTS unique_active_agent_per_workspace ON agent_keys(workspace_id) WHERE enabled = true'
  ]
)
ON CONFLICT (version) DO NOTHING;

-- Step 3: Verify everything is in sync
SELECT version, name
FROM supabase_migrations.schema_migrations
WHERE version >= '20251120000000'
ORDER BY version;

-- Expected output: Should show both 20251120000000 and 20251120000001

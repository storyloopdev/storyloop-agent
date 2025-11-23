-- Migration: Remove last_used_at column from agent_keys table
-- Rationale: API key validity is date-based (expires_at, revoked_at) only, no usage tracking needed

-- Drop the last_used_at column from agent_keys table
ALTER TABLE agent_keys
DROP COLUMN IF EXISTS last_used_at;

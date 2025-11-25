-- Migration: Switch API key hashing from bcrypt to SHA-256
-- Description: This is a BREAKING CHANGE - all existing API keys become invalid
--
-- Rationale:
-- - bcrypt is designed for low-entropy user passwords (slow, salted)
-- - API keys have 128-bit entropy (high-entropy, machine-generated)
-- - SHA-256 is industry standard for high-entropy tokens (GitHub, Stripe, Twilio)
-- - Enables O(1) lookup via indexed hash instead of O(N) bcrypt verification loop

-- ============================================================================
-- TRUNCATE EXISTING KEYS
-- ============================================================================
-- Existing keys are bcrypt hashes which cannot be converted to SHA-256.
-- Users must regenerate API keys via /settings/api-keys
TRUNCATE agent_keys CASCADE;

-- ============================================================================
-- UPDATE COLUMN COMMENTS
-- ============================================================================
-- Clarify that key_hash now stores SHA-256, not bcrypt
COMMENT ON COLUMN agent_keys.key_hash IS
  'SHA-256 hash of full API key for O(1) indexed lookup. Deterministic (not salted like bcrypt).';

COMMENT ON COLUMN agent_keys.key_prefix IS
  'First 12 characters of API key for UI display only (e.g., "agnt_a1b2c3d4"). NOT used for authentication.';

-- ============================================================================
-- VERIFY INDEX EXISTS
-- ============================================================================
-- The unique index on key_hash should already exist from the original migration.
-- This ensures O(1) lookup performance.
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_keys_key_hash ON agent_keys(key_hash);
-- Note: Already created as non-unique index + UNIQUE constraint on column. This is sufficient.

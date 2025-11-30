-- Migration: Queue Distribution
-- Adds EXCLUDED status and view tracking for fair queue distribution algorithm

-- Add EXCLUDED status to candidate_status enum
ALTER TYPE candidate_status ADD VALUE IF NOT EXISTS 'EXCLUDED';

-- Add view tracking columns for power-of-two-choices load balancing
ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_viewed_at timestamptz;

-- Index for efficient weighted random selection of PENDING candidates
CREATE INDEX IF NOT EXISTS idx_candidates_pending_distribution
ON candidates (workspace_id, status, dynamic_field_id)
WHERE status = 'PENDING';

-- Comment explaining the distribution algorithm
COMMENT ON COLUMN candidates.view_count IS 'Tracks how many times this candidate has been shown to users. Used by power-of-two-choices algorithm to distribute load evenly across candidates.';
COMMENT ON COLUMN candidates.last_viewed_at IS 'Timestamp of last time this candidate was shown. Can be used for view count decay.';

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

-- ============================================================================
-- RPC: Weighted Random Candidate Selection (Lottery Scheduling)
-- ============================================================================

-- Drop any existing versions with different signatures
DROP FUNCTION IF EXISTS get_weighted_random_candidates(uuid, uuid[], integer, integer, integer, integer);
DROP FUNCTION IF EXISTS get_weighted_random_candidates(uuid, text[], integer, integer, integer, integer);

CREATE OR REPLACE FUNCTION get_weighted_random_candidates(
  p_workspace_id uuid,
  p_field_ids text[],
  p_limit integer DEFAULT 5,
  p_base_tickets integer DEFAULT 10,
  p_suggestion_bonus integer DEFAULT 50,
  p_votes_multiplier integer DEFAULT 10
)
RETURNS SETOF candidates
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM candidates c
  WHERE c.workspace_id = p_workspace_id
    AND c.status = 'PENDING'::candidate_status
    AND c.kind = 'ADO_WORK_ITEM'::candidate_kind
    AND c.dynamic_field_id = ANY(p_field_ids)
  ORDER BY random() * (
    p_base_tickets +
    CASE WHEN c.kind = 'AI_SUGGESTION'::candidate_kind THEN p_suggestion_bonus ELSE 0 END +
    COALESCE(c.vote_count, 0) * p_votes_multiplier
  ) DESC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION get_weighted_random_candidates IS 'Lottery scheduling: selects K candidates with probability proportional to ticket weight. Suggestions and highly-voted items have more tickets.';

-- ============================================================================
-- RPC: Increment View Count (for distribution tracking)
-- ============================================================================

DROP FUNCTION IF EXISTS increment_candidate_view_count(uuid, uuid);

CREATE OR REPLACE FUNCTION increment_candidate_view_count(
  p_candidate_id uuid,
  p_workspace_id uuid
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
AS $$
BEGIN
  UPDATE candidates c
  SET
    view_count = c.view_count + 1,
    last_viewed_at = now()
  WHERE c.id = p_candidate_id
    AND c.workspace_id = p_workspace_id;
END;
$$;

COMMENT ON FUNCTION increment_candidate_view_count IS 'Atomically increments view count for power-of-two-choices load balancing.';

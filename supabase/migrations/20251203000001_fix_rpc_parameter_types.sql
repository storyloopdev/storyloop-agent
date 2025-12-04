-- Migration: Fix RPC Parameter Types
-- The candidates table uses TEXT for id and workspace_id columns,
-- but the RPC functions were incorrectly declared with uuid parameters.
-- This migration fixes the type mismatch.

-- ============================================================================
-- RPC: Weighted Random Candidate Selection (fix parameter types)
-- ============================================================================

-- Drop existing versions
DROP FUNCTION IF EXISTS get_weighted_random_candidates(uuid, uuid[], integer, integer, integer, integer);
DROP FUNCTION IF EXISTS get_weighted_random_candidates(uuid, text[], integer, integer, integer, integer);
DROP FUNCTION IF EXISTS get_weighted_random_candidates(text, text[], integer, integer, integer, integer);

CREATE OR REPLACE FUNCTION get_weighted_random_candidates(
  p_workspace_id text,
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

COMMENT ON FUNCTION get_weighted_random_candidates(text, text[], integer, integer, integer, integer) IS 'Lottery scheduling: selects K candidates with probability proportional to ticket weight. Suggestions and highly-voted items have more tickets.';

-- ============================================================================
-- RPC: Increment View Count (fix parameter types)
-- ============================================================================

DROP FUNCTION IF EXISTS increment_candidate_view_count(uuid, uuid);
DROP FUNCTION IF EXISTS increment_candidate_view_count(text, text);

CREATE OR REPLACE FUNCTION increment_candidate_view_count(
  p_candidate_id text,
  p_workspace_id text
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

COMMENT ON FUNCTION increment_candidate_view_count(text, text) IS 'Atomically increments view count for power-of-two-choices load balancing.';

-- Migration: Add missing vote_count column
-- The get_weighted_random_candidates RPC references vote_count but it was never added

ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS vote_count integer NOT NULL DEFAULT 0;

COMMENT ON COLUMN candidates.vote_count IS 'Denormalized vote count. Maintained by trigger for lottery scheduling performance.';

-- Trigger function to update vote_count when votes change
CREATE OR REPLACE FUNCTION update_candidate_vote_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE candidates SET vote_count = vote_count + 1 WHERE id = NEW.candidate_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE candidates SET vote_count = vote_count - 1 WHERE id = OLD.candidate_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Create trigger on votes table
DROP TRIGGER IF EXISTS trigger_update_candidate_vote_count ON votes;
CREATE TRIGGER trigger_update_candidate_vote_count
AFTER INSERT OR DELETE ON votes
FOR EACH ROW
EXECUTE FUNCTION update_candidate_vote_count();

-- Backfill existing vote counts
UPDATE candidates c
SET vote_count = (SELECT COUNT(*) FROM votes v WHERE v.candidate_id = c.id);

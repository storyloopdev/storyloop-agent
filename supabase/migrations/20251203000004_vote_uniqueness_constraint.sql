-- Migration: Add Vote Uniqueness Constraint
--
-- Ensures each user can only vote once per candidate.
-- Multiple users can vote on the same candidate, but a single user
-- cannot vote twice on the same candidate.

-- First, remove any duplicate votes (keep the earliest vote per user per candidate)
DELETE FROM votes v1
USING votes v2
WHERE v1.candidate_id = v2.candidate_id
  AND v1.reviewer_id = v2.reviewer_id
  AND v1.created_at > v2.created_at;

-- Add unique constraint on (candidate_id, reviewer_id)
-- This prevents duplicate votes from the same user on the same candidate
ALTER TABLE votes
ADD CONSTRAINT votes_candidate_reviewer_unique
UNIQUE (candidate_id, reviewer_id);

-- Add index to support the constraint lookup
CREATE INDEX IF NOT EXISTS idx_votes_candidate_reviewer
ON votes (candidate_id, reviewer_id);

-- Migration: Review Comments
-- Allows reviewers to leave feedback on work items during review.
-- Comments are workspace-scoped and labeled with which field they relate to.

-- ============================================================================
-- REVIEW COMMENTS TABLE
-- ============================================================================

CREATE TABLE review_comments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) <= 200),
  dynamic_field_id TEXT,  -- which field was being reviewed when comment was made
  author_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vote_id TEXT REFERENCES votes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Comments explaining the table
COMMENT ON TABLE review_comments IS 'Stores reviewer feedback on work items. Comments are workspace-scoped and passed to AI suggestion generator.';
COMMENT ON COLUMN review_comments.content IS 'Comment text, max 200 characters (tweet-length)';
COMMENT ON COLUMN review_comments.dynamic_field_id IS 'The field being reviewed when the comment was made (for context pill display)';
COMMENT ON COLUMN review_comments.vote_id IS 'Optional link to the vote that was cast with this comment';

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Primary lookups
CREATE INDEX idx_review_comments_workspace_id ON review_comments(workspace_id);
CREATE INDEX idx_review_comments_candidate_id ON review_comments(candidate_id);
CREATE INDEX idx_review_comments_author_id ON review_comments(author_id);
CREATE INDEX idx_review_comments_created_at ON review_comments(created_at DESC);

-- Composite index for AI comment selection (workspace + candidate + recency)
CREATE INDEX idx_review_comments_ai_selection
  ON review_comments(workspace_id, candidate_id, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE review_comments ENABLE ROW LEVEL SECURITY;

-- Users can read comments in their workspaces
CREATE POLICY "Users can read workspace comments"
  ON review_comments FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Users can create comments in their workspaces
CREATE POLICY "Users can create workspace comments"
  ON review_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    workspace_id IN (SELECT get_user_workspace_ids())
    AND author_id = auth.uid()
  );

-- Users can delete their own comments
CREATE POLICY "Users can delete own comments"
  ON review_comments FOR DELETE
  TO authenticated
  USING (author_id = auth.uid());

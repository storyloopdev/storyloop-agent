-- adno Row Level Security (RLS) Policies
-- This migration adds security policies to all tables

-- ============================================================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================================================

-- Function to check if user is admin (stored in auth.users.raw_user_meta_data)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    SELECT (raw_user_meta_data->>'role' = 'ADMIN')
    FROM auth.users
    WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- CANDIDATES TABLE RLS
-- ============================================================================

-- Anyone authenticated can read candidates
CREATE POLICY "Authenticated users can read candidates"
  ON candidates FOR SELECT
  TO authenticated
  USING (true);

-- Anyone authenticated can insert candidates (for suggestions)
CREATE POLICY "Authenticated users can create candidates"
  ON candidates FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Anyone authenticated can update candidates (for voting/status changes)
CREATE POLICY "Authenticated users can update candidates"
  ON candidates FOR UPDATE
  TO authenticated
  USING (true);

-- Only admins can delete candidates
CREATE POLICY "Admins can delete candidates"
  ON candidates FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================================================
-- VOTES TABLE RLS
-- ============================================================================

-- Anyone authenticated can read votes
CREATE POLICY "Authenticated users can read votes"
  ON votes FOR SELECT
  TO authenticated
  USING (true);

-- Anyone authenticated can insert votes
CREATE POLICY "Authenticated users can create votes"
  ON votes FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Users can only update their own votes
CREATE POLICY "Users can update their own votes"
  ON votes FOR UPDATE
  TO authenticated
  USING (reviewer_id = auth.uid());

-- Users can only delete their own votes
CREATE POLICY "Users can delete their own votes"
  ON votes FOR DELETE
  TO authenticated
  USING (reviewer_id = auth.uid());

-- ============================================================================
-- REVIEW ACTIONS TABLE RLS
-- ============================================================================

-- Anyone authenticated can read review actions
CREATE POLICY "Authenticated users can read review actions"
  ON review_actions FOR SELECT
  TO authenticated
  USING (true);

-- Anyone authenticated can insert review actions (audit trail)
CREATE POLICY "Authenticated users can create review actions"
  ON review_actions FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- No updates or deletes allowed (audit trail is immutable)

-- ============================================================================
-- BACKGROUND JOBS TABLE RLS
-- ============================================================================

-- Only admins can read background jobs
CREATE POLICY "Admins can read background jobs"
  ON background_jobs FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only service role can insert/update/delete background jobs (workers)
-- Note: Service role bypasses RLS, so these policies are for documentation
CREATE POLICY "Service role can manage background jobs"
  ON background_jobs FOR ALL
  TO service_role
  USING (true);

-- ============================================================================
-- AGENTS TABLE RLS
-- ============================================================================

-- Only admins can read agents
CREATE POLICY "Admins can read agents"
  ON agents FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only admins can update agents (enable/disable, concurrency)
CREATE POLICY "Admins can update agents"
  ON agents FOR UPDATE
  TO authenticated
  USING (is_admin());

-- Only service role can insert/delete agents (workers register themselves)
CREATE POLICY "Service role can manage agents"
  ON agents FOR ALL
  TO service_role
  USING (true);

-- ============================================================================
-- SETTINGS TABLE RLS
-- ============================================================================

-- Only admins can read settings
CREATE POLICY "Admins can read settings"
  ON settings FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only admins can insert/update settings
CREATE POLICY "Admins can manage settings"
  ON settings FOR ALL
  TO authenticated
  USING (is_admin());

-- ============================================================================
-- SYNC RUNS TABLE RLS
-- ============================================================================

-- Only admins can read sync runs
CREATE POLICY "Admins can read sync runs"
  ON sync_runs FOR SELECT
  TO authenticated
  USING (is_admin());

-- Only service role can insert/update sync runs (workers)
CREATE POLICY "Service role can manage sync runs"
  ON sync_runs FOR ALL
  TO service_role
  USING (true);

-- ============================================================================
-- POINT EVENTS TABLE RLS
-- ============================================================================

-- Anyone authenticated can read point events (for leaderboard)
CREATE POLICY "Authenticated users can read point events"
  ON point_events FOR SELECT
  TO authenticated
  USING (true);

-- Users can only read their own detailed point events
CREATE POLICY "Users can read their own point events"
  ON point_events FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Only service role can insert point events (awarded by system)
CREATE POLICY "Service role can create point events"
  ON point_events FOR INSERT
  TO service_role
  WITH CHECK (true);

-- No updates or deletes allowed (point history is immutable)

-- ============================================================================
-- NOTES
-- ============================================================================

-- These policies assume:
-- 1. User role is stored in auth.users.raw_user_meta_data.role
-- 2. Background workers use the service_role key (bypasses RLS)
-- 3. Point events and review actions are immutable audit trails
-- 4. Settings and agents are admin-only
-- 5. Candidates and votes are accessible to all authenticated users

-- ============================================================================
-- ANALYTICS TABLES MIGRATION
-- ============================================================================
-- Adds tables for tracking quality metrics, user engagement, and patterns
-- to power the analytics dashboard.

-- ============================================================================
-- WORKSPACE DAILY METRICS TABLE
-- ============================================================================
-- Pre-aggregated daily metrics per workspace for efficient dashboard queries

CREATE TABLE workspace_daily_metrics (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,

  -- Quality metrics
  total_reviews INT NOT NULL DEFAULT 0,
  yes_votes INT NOT NULL DEFAULT 0,
  no_votes INT NOT NULL DEFAULT 0,
  acceptance_rate DECIMAL(5,2),

  -- Field breakdown
  title_reviews INT NOT NULL DEFAULT 0,
  title_yes_votes INT NOT NULL DEFAULT 0,
  description_reviews INT NOT NULL DEFAULT 0,
  description_yes_votes INT NOT NULL DEFAULT 0,
  acceptance_criteria_reviews INT NOT NULL DEFAULT 0,
  acceptance_criteria_yes_votes INT NOT NULL DEFAULT 0,

  -- Engagement
  unique_reviewers INT NOT NULL DEFAULT 0,

  -- Suggestions
  suggestions_shown INT NOT NULL DEFAULT 0,
  suggestions_accepted INT NOT NULL DEFAULT 0,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(workspace_id, metric_date)
);

-- ============================================================================
-- USER DAILY METRICS TABLE
-- ============================================================================
-- Per-user daily metrics for individual engagement tracking

CREATE TABLE user_daily_metrics (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  metric_date DATE NOT NULL,

  -- Activity
  reviews_completed INT NOT NULL DEFAULT 0,
  yes_votes INT NOT NULL DEFAULT 0,
  no_votes INT NOT NULL DEFAULT 0,

  -- Streak tracking
  current_streak INT NOT NULL DEFAULT 0,
  longest_streak INT NOT NULL DEFAULT 0,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(workspace_id, user_id, metric_date)
);

-- ============================================================================
-- QUALITY PATTERNS TABLE
-- ============================================================================
-- Detected patterns from rejected items for learning feedback

CREATE TABLE quality_patterns (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,

  pattern_type TEXT NOT NULL, -- 'VAGUE_LANGUAGE', 'MISSING_AC', 'TOO_BROAD', etc.
  pattern_name TEXT NOT NULL,
  description TEXT,

  -- Statistics
  occurrence_count INT NOT NULL DEFAULT 0,
  last_seen_at TIMESTAMPTZ,

  -- Field distribution (JSON: {"TITLE": 5, "DESCRIPTION": 12, "ACCEPTANCE_CRITERIA": 3})
  field_distribution JSONB NOT NULL DEFAULT '{}',

  -- Guidance text for tooltips/hints
  guidance_text TEXT,

  -- Example candidates (array of candidate IDs)
  example_candidate_ids TEXT[] DEFAULT ARRAY[]::TEXT[],

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(workspace_id, pattern_type)
);

-- ============================================================================
-- USER ACHIEVEMENTS TABLE
-- ============================================================================
-- Tracks earned achievements/milestones per user

CREATE TABLE user_achievements (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,

  achievement_type TEXT NOT NULL, -- 'REVIEWS_10', 'REVIEWS_50', 'STREAK_7', 'STREAK_30', etc.
  achievement_name TEXT NOT NULL,
  achievement_description TEXT,

  -- When earned
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Metadata (e.g., { "milestone": 50, "actualValue": 53 })
  metadata JSONB,

  UNIQUE(workspace_id, user_id, achievement_type)
);

-- ============================================================================
-- USER STREAKS TABLE
-- ============================================================================
-- Tracks current and historical streaks per user per workspace

CREATE TABLE user_streaks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,

  -- Current streak
  current_streak INT NOT NULL DEFAULT 0,
  streak_start_date DATE,
  last_activity_date DATE,

  -- Historical
  longest_streak INT NOT NULL DEFAULT 0,
  longest_streak_start DATE,
  longest_streak_end DATE,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(workspace_id, user_id)
);

-- ============================================================================
-- CANDIDATES TABLE UPDATE
-- ============================================================================
-- Add first_reviewed_at for timing metrics

ALTER TABLE candidates
ADD COLUMN IF NOT EXISTS first_reviewed_at TIMESTAMPTZ;

COMMENT ON COLUMN candidates.first_reviewed_at IS 'Timestamp of the first vote on this candidate, used for time-to-first-review metrics';

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Workspace daily metrics indexes
CREATE INDEX idx_workspace_daily_metrics_workspace_id
  ON workspace_daily_metrics(workspace_id);
CREATE INDEX idx_workspace_daily_metrics_date
  ON workspace_daily_metrics(metric_date DESC);
CREATE INDEX idx_workspace_daily_metrics_workspace_date
  ON workspace_daily_metrics(workspace_id, metric_date DESC);

-- User daily metrics indexes
CREATE INDEX idx_user_daily_metrics_workspace_id
  ON user_daily_metrics(workspace_id);
CREATE INDEX idx_user_daily_metrics_user_id
  ON user_daily_metrics(user_id);
CREATE INDEX idx_user_daily_metrics_date
  ON user_daily_metrics(metric_date DESC);
CREATE INDEX idx_user_daily_metrics_workspace_user_date
  ON user_daily_metrics(workspace_id, user_id, metric_date DESC);

-- Quality patterns indexes
CREATE INDEX idx_quality_patterns_workspace_id
  ON quality_patterns(workspace_id);
CREATE INDEX idx_quality_patterns_pattern_type
  ON quality_patterns(pattern_type);
CREATE INDEX idx_quality_patterns_occurrence
  ON quality_patterns(occurrence_count DESC);

-- User achievements indexes
CREATE INDEX idx_user_achievements_workspace_id
  ON user_achievements(workspace_id);
CREATE INDEX idx_user_achievements_user_id
  ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_earned_at
  ON user_achievements(earned_at DESC);

-- User streaks indexes
CREATE INDEX idx_user_streaks_workspace_id
  ON user_streaks(workspace_id);
CREATE INDEX idx_user_streaks_user_id
  ON user_streaks(user_id);
CREATE INDEX idx_user_streaks_current
  ON user_streaks(current_streak DESC);

-- Candidates first_reviewed_at index
CREATE INDEX idx_candidates_first_reviewed_at
  ON candidates(first_reviewed_at)
  WHERE first_reviewed_at IS NOT NULL;

-- ============================================================================
-- TRIGGER: Set first_reviewed_at on first vote
-- ============================================================================

CREATE OR REPLACE FUNCTION set_candidate_first_reviewed_at()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE candidates
  SET first_reviewed_at = NEW.created_at
  WHERE id = NEW.candidate_id
    AND first_reviewed_at IS NULL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_first_reviewed_at
AFTER INSERT ON votes
FOR EACH ROW
EXECUTE FUNCTION set_candidate_first_reviewed_at();

COMMENT ON FUNCTION set_candidate_first_reviewed_at() IS
'Sets the first_reviewed_at timestamp on a candidate when the first vote is cast';

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE workspace_daily_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_streaks ENABLE ROW LEVEL SECURITY;

-- Workspace daily metrics policies
CREATE POLICY "Users can read their workspace daily metrics"
  ON workspace_daily_metrics FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Service can insert workspace daily metrics"
  ON workspace_daily_metrics FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Service can update workspace daily metrics"
  ON workspace_daily_metrics FOR UPDATE
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- User daily metrics policies
CREATE POLICY "Users can read their workspace user daily metrics"
  ON user_daily_metrics FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Service can insert user daily metrics"
  ON user_daily_metrics FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Service can update user daily metrics"
  ON user_daily_metrics FOR UPDATE
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- Quality patterns policies
CREATE POLICY "Users can read their workspace quality patterns"
  ON quality_patterns FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Admins can manage quality patterns"
  ON quality_patterns FOR ALL
  TO authenticated
  USING (is_workspace_admin(workspace_id));

-- User achievements policies
CREATE POLICY "Users can read their workspace achievements"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Service can insert achievements"
  ON user_achievements FOR INSERT
  TO authenticated
  WITH CHECK (workspace_id IN (SELECT get_user_workspace_ids()));

-- User streaks policies
CREATE POLICY "Users can read their workspace streaks"
  ON user_streaks FOR SELECT
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

CREATE POLICY "Service can manage streaks"
  ON user_streaks FOR ALL
  TO authenticated
  USING (workspace_id IN (SELECT get_user_workspace_ids()));

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE workspace_daily_metrics IS 'Pre-aggregated daily metrics per workspace for analytics dashboard';
COMMENT ON TABLE user_daily_metrics IS 'Per-user daily metrics for engagement tracking and streaks';
COMMENT ON TABLE quality_patterns IS 'Detected patterns from rejected items for learning feedback';
COMMENT ON TABLE user_achievements IS 'Earned achievements and milestones per user';
COMMENT ON TABLE user_streaks IS 'Current and historical streak tracking per user';

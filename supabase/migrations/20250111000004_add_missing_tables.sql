-- Add missing tables that failed due to auth.users FK constraint

-- VOTES TABLE
CREATE TABLE IF NOT EXISTS votes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  candidate_id TEXT NOT NULL,
  resolution vote_resolution NOT NULL,
  reviewer_id UUID,  -- References users.id (local) or auth.users.id (Supabase hosted)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(candidate_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_votes_candidate_id_created_at ON votes(candidate_id, created_at);

-- REVIEW ACTIONS TABLE
CREATE TABLE IF NOT EXISTS review_actions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  candidate_id TEXT NOT NULL,
  reviewer_id UUID,  -- References users.id (local) or auth.users.id (Supabase hosted)
  resolution vote_resolution NOT NULL,
  clarity_score DOUBLE PRECISION,
  clarity_report JSONB,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_review_actions_candidate_id_recorded_at ON review_actions(candidate_id, recorded_at);

-- POINT EVENTS TABLE
CREATE TABLE IF NOT EXISTS point_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id UUID NOT NULL,  -- References users.id (local) or auth.users.id (Supabase hosted)
  point_value INTEGER NOT NULL,  -- Can be negative for penalties
  event_type point_event_type NOT NULL,
  source_candidate_id TEXT,
  metadata JSONB,  -- Context: field, resolution, rank, etc.
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (source_candidate_id) REFERENCES candidates(id) ON DELETE SET NULL,
  UNIQUE(source_candidate_id, event_type, user_id)  -- Idempotency: prevent duplicate awards
);

CREATE INDEX IF NOT EXISTS idx_point_events_user_id_awarded_at ON point_events(user_id, awarded_at);
CREATE INDEX IF NOT EXISTS idx_point_events_source_candidate_id_event_type_user_id ON point_events(source_candidate_id, event_type, user_id);
CREATE INDEX IF NOT EXISTS idx_point_events_awarded_at ON point_events(awarded_at);
CREATE INDEX IF NOT EXISTS idx_point_events_event_type_awarded_at ON point_events(event_type, awarded_at);

-- Enable RLS
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_events ENABLE ROW LEVEL SECURITY;

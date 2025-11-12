-- For local development: Create a users table since we don't have Supabase auth schema
-- In production Supabase, this table wouldn't be needed (would use auth.users directly)

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Metadata that Supabase would store in user_metadata
  raw_user_meta_data JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_users_email ON users(email);

-- Trigger to update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Now add the foreign key constraints that failed before
ALTER TABLE votes
  DROP CONSTRAINT IF EXISTS votes_reviewer_id_fkey,
  ADD CONSTRAINT votes_reviewer_id_fkey
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE review_actions
  DROP CONSTRAINT IF EXISTS review_actions_reviewer_id_fkey,
  ADD CONSTRAINT review_actions_reviewer_id_fkey
  FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE point_events
  DROP CONSTRAINT IF EXISTS point_events_user_id_fkey,
  ADD CONSTRAINT point_events_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS policies for users table
CREATE POLICY "Users can read their own data"
  ON users FOR SELECT
  USING (id = current_setting('app.current_user_id', true)::uuid);

CREATE POLICY "Users can update their own data"
  ON users FOR UPDATE
  USING (id = current_setting('app.current_user_id', true)::uuid);

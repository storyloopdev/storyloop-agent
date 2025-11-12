-- Fix migration: Use Supabase auth.users instead of local users table
-- This migration corrects the foreign key references to point to auth.users

-- Drop the local users table
DROP TABLE IF EXISTS users CASCADE;

-- Update foreign key constraints to reference auth.users
ALTER TABLE votes
  DROP CONSTRAINT IF EXISTS votes_reviewer_id_fkey,
  ADD CONSTRAINT votes_reviewer_id_fkey
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE review_actions
  DROP CONSTRAINT IF EXISTS review_actions_reviewer_id_fkey,
  ADD CONSTRAINT review_actions_reviewer_id_fkey
  FOREIGN KEY (reviewer_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE point_events
  DROP CONSTRAINT IF EXISTS point_events_user_id_fkey,
  ADD CONSTRAINT point_events_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

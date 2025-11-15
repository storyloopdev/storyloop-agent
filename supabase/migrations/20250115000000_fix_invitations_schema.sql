-- ============================================================================
-- Migration: Fix Invitations Schema
-- Description: Add missing accepted_by column and improve invitation expiry handling
-- ============================================================================

-- Add accepted_by column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'invitations' AND column_name = 'accepted_by'
  ) THEN
    ALTER TABLE invitations 
    ADD COLUMN accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_invitations_accepted_by ON invitations(accepted_by);
  END IF;
END $$;

-- Create function to automatically mark expired invitations
CREATE OR REPLACE FUNCTION mark_expired_invitations()
RETURNS void AS $$
BEGIN
  UPDATE invitations
  SET status = 'EXPIRED'
  WHERE status = 'PENDING'
    AND expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a trigger function that checks expiry on select (optional - for real-time checking)
-- This is a lightweight check that can be called periodically
-- For production, consider using pg_cron or Supabase Edge Functions for scheduled cleanup

COMMENT ON FUNCTION mark_expired_invitations() IS 'Marks all expired pending invitations as EXPIRED. Should be called periodically via cron or edge function.';


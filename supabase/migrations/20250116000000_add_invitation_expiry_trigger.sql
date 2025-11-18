-- ============================================================================
-- Migration: Add Automatic Invitation Expiry Handling
-- Description: Add trigger to automatically mark expired invitations and improve expiry checks
-- ============================================================================

-- Create a function that checks and marks expired invitations whenever invitations are queried
CREATE OR REPLACE FUNCTION check_and_mark_expired_invitations()
RETURNS trigger AS $$
BEGIN
  -- Mark any expired invitations as EXPIRED before returning results
  UPDATE invitations
  SET status = 'EXPIRED',
      updated_at = now()
  WHERE status = 'PENDING'
    AND expires_at < now();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a statement-level trigger that runs before SELECT operations
-- This ensures expired invitations are marked before being returned
CREATE OR REPLACE FUNCTION auto_expire_invitations()
RETURNS event_trigger AS $$
BEGIN
  -- This would require event triggers which are not available in RLS context
  -- Instead, we'll use a different approach with a periodic check
END;
$$ LANGUAGE plpgsql;

-- Alternative approach: Create a function that wraps invitation queries
-- This function checks expiry before returning results
CREATE OR REPLACE FUNCTION get_valid_invitation(token_param TEXT)
RETURNS TABLE (
  id TEXT,
  organization_id TEXT,
  email TEXT,
  role organization_role,
  token TEXT,
  status invitation_status,
  invited_by UUID,
  invited_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  accepted_by UUID,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  -- First, mark any expired invitations
  UPDATE invitations
  SET status = 'EXPIRED',
      updated_at = now()
  WHERE status = 'PENDING'
    AND expires_at < now()
    AND token = token_param;

  -- Then return the invitation
  RETURN QUERY
  SELECT i.*
  FROM invitations i
  WHERE i.token = token_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a scheduled job to periodically clean up expired invitations
-- Note: This requires pg_cron extension or Supabase Edge Functions
-- For now, we'll create the function that can be called manually or via cron

CREATE OR REPLACE FUNCTION cleanup_expired_invitations()
RETURNS INTEGER AS $$
DECLARE
  expired_count INTEGER;
BEGIN
  UPDATE invitations
  SET status = 'EXPIRED',
      updated_at = now()
  WHERE status = 'PENDING'
    AND expires_at < now();

  GET DIAGNOSTICS expired_count = ROW_COUNT;

  -- Log the cleanup
  RAISE NOTICE 'Marked % expired invitations', expired_count;

  RETURN expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add check constraint to ensure expired_at is always set for new invitations
ALTER TABLE invitations
ADD CONSTRAINT check_expires_at_required
CHECK (expires_at IS NOT NULL);

-- Add index to improve performance of expiry queries
CREATE INDEX IF NOT EXISTS idx_invitations_expires_at
ON invitations(expires_at)
WHERE status = 'PENDING';

-- Add a composite index for efficient expiry checks
CREATE INDEX IF NOT EXISTS idx_invitations_status_expires
ON invitations(status, expires_at)
WHERE status = 'PENDING';

-- Update any existing PENDING invitations that are past expiry
UPDATE invitations
SET status = 'EXPIRED',
    updated_at = now()
WHERE status = 'PENDING'
  AND expires_at < now();

-- Add comment for documentation
COMMENT ON FUNCTION get_valid_invitation(TEXT) IS 'Retrieves an invitation by token, automatically marking it as expired if past expiry date';
COMMENT ON FUNCTION cleanup_expired_invitations() IS 'Marks all expired pending invitations as EXPIRED. Returns count of expired invitations. Should be called periodically.';
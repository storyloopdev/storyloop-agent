-- ============================================================================
-- Migration: Add Onboarding Step Tracking
-- Description: Adds current_onboarding_step to organizations table to track
--              onboarding progress and prevent users from losing their place
-- ============================================================================

-- Add current_onboarding_step column to organizations
ALTER TABLE organizations
ADD COLUMN current_onboarding_step TEXT;

-- Create index for faster lookups
CREATE INDEX idx_organizations_onboarding_step ON organizations(current_onboarding_step);

-- Add comment
COMMENT ON COLUMN organizations.current_onboarding_step IS 'Tracks the current step in the onboarding wizard. NULL means onboarding is complete.';

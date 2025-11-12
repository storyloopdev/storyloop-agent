-- ============================================================================
-- Migration: Remove Auto-Organization Creation Trigger
-- Description: Removes the problematic trigger that causes "Database error saving new user"
--              Organization assignment is handled by /auth/complete-profile instead
-- ============================================================================

-- Drop the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop the function
DROP FUNCTION IF EXISTS create_org_for_first_user();

-- Note: Organization assignment is now handled explicitly in the application layer
-- via the completeProfile server action at /auth/complete-profile

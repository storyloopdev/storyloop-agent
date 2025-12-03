-- Migration: Recover Incorrectly Excluded Candidates
--
-- Bug: feed.ts was incorrectly marking candidates as EXCLUDED at review time
-- when ADO returned empty content, even though the stored field_content was valid.
-- Exclusions should only happen at sync time, not at review time.
--
-- This migration recovers candidates that were incorrectly excluded by resetting
-- them to PENDING status if they have valid stored field_content.

-- Reset candidates that were incorrectly excluded at review time
UPDATE candidates
SET
  status = 'PENDING',
  updated_at = now()
WHERE status = 'EXCLUDED'
  AND field_content IS NOT NULL
  AND field_content != ''
  AND kind = 'ADO_WORK_ITEM';

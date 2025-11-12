-- ============================================================================
-- Migration: Add organization_id to Tenant-Scoped Tables
-- Description: Adds organization_id foreign key to all tables that should be scoped to organizations
-- ============================================================================

-- Add organization_id to all tenant-scoped tables
-- Note: Initially NULL to allow data migration, will be made NOT NULL in later migration

ALTER TABLE candidates
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE votes
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE review_actions
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE background_jobs
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE agents
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE sync_runs
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE point_events
  ADD COLUMN organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE;

-- Create indexes for performance (critical for RLS policies)
CREATE INDEX idx_candidates_organization_id ON candidates(organization_id);
CREATE INDEX idx_votes_organization_id ON votes(organization_id);
CREATE INDEX idx_review_actions_organization_id ON review_actions(organization_id);
CREATE INDEX idx_background_jobs_organization_id ON background_jobs(organization_id);
CREATE INDEX idx_agents_organization_id ON agents(organization_id);
CREATE INDEX idx_sync_runs_organization_id ON sync_runs(organization_id);
CREATE INDEX idx_point_events_organization_id ON point_events(organization_id);

-- Composite indexes for common queries
CREATE INDEX idx_candidates_org_status_updated
  ON candidates(organization_id, status, updated_at);

CREATE INDEX idx_votes_org_candidate
  ON votes(organization_id, candidate_id);

CREATE INDEX idx_background_jobs_org_type_status
  ON background_jobs(organization_id, type, status);

CREATE INDEX idx_agents_org_type_status
  ON agents(organization_id, agent_type, status);

-- Note: settings table will be dropped in favor of organization config columns

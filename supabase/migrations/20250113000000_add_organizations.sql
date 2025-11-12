-- ============================================================================
-- Migration: Add Organizations and Multi-Tenancy Foundation
-- Description: Creates organizations, organization_members, and invitations tables
-- ============================================================================

-- Create organization role enum
CREATE TYPE organization_role AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- Create invitation status enum
CREATE TYPE invitation_status AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');

-- ============================================================================
-- ORGANIZATIONS TABLE
-- ============================================================================

CREATE TABLE organizations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,

  -- ADO configuration (moved from settings table)
  ado_organization TEXT,
  ado_project TEXT,
  ado_team TEXT,
  ado_pat_token_encrypted TEXT,
  ado_metadata_fields TEXT[] DEFAULT '{}',
  ado_last_sync_at TIMESTAMPTZ,
  ado_last_sync_item_count INTEGER,

  -- Clarity configuration
  clarity_endpoint TEXT,
  clarity_deployment TEXT,
  clarity_api_key_encrypted TEXT,
  clarity_rules TEXT[] DEFAULT '{}',
  clarity_updated_at TIMESTAMPTZ,

  -- Leaderboard settings
  approval_threshold INTEGER NOT NULL DEFAULT 3,
  suggestion_points INTEGER NOT NULL DEFAULT 10,
  first_approval_bonus INTEGER NOT NULL DEFAULT 5,
  clarity_vote_points INTEGER NOT NULL DEFAULT 1,

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_created_by ON organizations(created_by);

-- ============================================================================
-- ORGANIZATION MEMBERS TABLE
-- ============================================================================

CREATE TABLE organization_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role organization_role NOT NULL DEFAULT 'MEMBER',
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invited_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(organization_id, user_id)
);

CREATE INDEX idx_organization_members_org_id ON organization_members(organization_id);
CREATE INDEX idx_organization_members_user_id ON organization_members(user_id);
CREATE INDEX idx_organization_members_role ON organization_members(organization_id, role);

-- ============================================================================
-- INVITATIONS TABLE
-- ============================================================================

CREATE TABLE invitations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role organization_role NOT NULL DEFAULT 'MEMBER',
  token TEXT UNIQUE NOT NULL,
  status invitation_status NOT NULL DEFAULT 'PENDING',

  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent duplicate pending invites for same email in same org
CREATE UNIQUE INDEX idx_invitations_unique_pending
  ON invitations(organization_id, email, status)
  WHERE status = 'PENDING';

CREATE INDEX idx_invitations_token ON invitations(token);
CREATE INDEX idx_invitations_email_status ON invitations(email, status);
CREATE INDEX idx_invitations_org_id_status ON invitations(organization_id, status);

-- ============================================================================
-- TRIGGERS FOR updated_at
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organization_members_updated_at
  BEFORE UPDATE ON organization_members
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invitations_updated_at
  BEFORE UPDATE ON invitations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- Note: Policies will be added in a later migration after data migration

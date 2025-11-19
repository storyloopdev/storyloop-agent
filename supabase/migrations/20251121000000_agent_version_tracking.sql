-- Agent Version Tracking Migration
-- Enables version management, rollout tracking, and self-update capabilities

-- Agent version releases table
CREATE TABLE IF NOT EXISTS agent_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL UNIQUE, -- Semantic version (e.g., "1.0.0")
  release_tag TEXT NOT NULL, -- Git tag (e.g., "agent-v1.0.0")
  binary_url TEXT NOT NULL, -- GitHub release URL
  checksum_sha256 TEXT NOT NULL, -- SHA256 hash for verification
  release_notes TEXT, -- Markdown release notes
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_stable BOOLEAN NOT NULL DEFAULT TRUE, -- False for pre-release/beta
  min_compatible_version TEXT, -- Minimum version that can auto-upgrade to this
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Rollout configuration per version
CREATE TABLE IF NOT EXISTS agent_version_rollouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES agent_versions(id) ON DELETE CASCADE,
  rollout_percentage INT NOT NULL DEFAULT 0 CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100),
  is_recommended BOOLEAN NOT NULL DEFAULT FALSE, -- Is this the recommended version?
  is_required BOOLEAN NOT NULL DEFAULT FALSE, -- Must all agents upgrade to this?
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(version_id)
);

-- Track which agents are running which versions
ALTER TABLE agents
ADD COLUMN IF NOT EXISTS current_version TEXT,
ADD COLUMN IF NOT EXISTS last_version_check_at TIMESTAMPTZ;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_agent_versions_published_at ON agent_versions(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_versions_is_stable ON agent_versions(is_stable) WHERE is_stable = TRUE;
CREATE INDEX IF NOT EXISTS idx_agent_version_rollouts_recommended ON agent_version_rollouts(is_recommended) WHERE is_recommended = TRUE;
CREATE INDEX IF NOT EXISTS idx_agents_current_version ON agents(current_version);

-- Insert the current release (v1.0.0)
INSERT INTO agent_versions (
  version,
  release_tag,
  binary_url,
  checksum_sha256,
  release_notes,
  is_stable
) VALUES (
  '1.0.0',
  'agent-v1.0.0',
  'https://github.com/r-wa/adno/releases/download/agent-v1.0.0/adno-agent-windows-x64.exe',
  '', -- Will be populated by admin after first successful build
  '## Agent Release v1.0.0

### Windows Installation

1. Download `adno-agent-windows-x64.exe`
2. Verify checksum (optional)
3. Run the agent

### Features

- ADO sync background processing
- Clarity suggestion generation
- Health check endpoint
- Configurable polling and concurrency',
  TRUE
) ON CONFLICT (version) DO NOTHING;

-- Set v1.0.0 as recommended with 100% rollout
INSERT INTO agent_version_rollouts (
  version_id,
  rollout_percentage,
  is_recommended
)
SELECT
  id,
  100,
  TRUE
FROM agent_versions
WHERE version = '1.0.0'
ON CONFLICT (version_id) DO UPDATE SET
  rollout_percentage = 100,
  is_recommended = TRUE,
  updated_at = NOW();

-- Add helpful comments
COMMENT ON TABLE agent_versions IS 'Tracks all published agent releases';
COMMENT ON TABLE agent_version_rollouts IS 'Controls version rollout percentages and recommendations';
COMMENT ON COLUMN agents.current_version IS 'Version reported by agent in heartbeat';
COMMENT ON COLUMN agents.last_version_check_at IS 'Last time agent checked for updates';

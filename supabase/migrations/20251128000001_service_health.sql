-- ============================================================================
-- SERVICE HEALTH TABLE
-- ============================================================================
-- Tracks external service health for circuit breaker pattern implementation.
-- Monitors Azure DevOps and Azure OpenAI connection states per workspace.
--
-- Based on industry patterns:
-- - Resilience4j circuit breaker states (healthy/degraded/unavailable)
-- - AWS SDK exponential backoff with consecutive failure tracking
-- - Polly transient error classification

-- Create enum for service types
CREATE TYPE service_type AS ENUM ('azure_devops', 'azure_openai');

-- Create enum for health states (maps to circuit breaker states)
-- healthy = CLOSED (normal operation)
-- degraded = HALF_OPEN (testing recovery)
-- unavailable = OPEN (circuit tripped, failing fast)
CREATE TYPE health_state AS ENUM ('healthy', 'degraded', 'unavailable');

-- Service health table (tracks circuit breaker state per service per workspace)
CREATE TABLE service_health (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  service_type service_type NOT NULL,

  -- Circuit breaker state
  state health_state NOT NULL DEFAULT 'healthy',
  consecutive_failures INTEGER NOT NULL DEFAULT 0,

  -- Last failure details (for diagnosis and UI display)
  last_failure_at TIMESTAMPTZ,
  last_failure_code TEXT,        -- HTTP status or error code (e.g., '401', 'ETIMEDOUT')
  last_failure_error TEXT,       -- User-friendly error message

  -- Last success (for recovery detection)
  last_success_at TIMESTAMPTZ,

  -- Circuit timing (when circuit opened, for recovery timeout calculation)
  circuit_opened_at TIMESTAMPTZ,

  -- Audit
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Primary key is workspace + service combination
  PRIMARY KEY (workspace_id, service_type)
);

-- Index for quick workspace lookups
CREATE INDEX idx_service_health_workspace ON service_health(workspace_id);

-- Index for finding unhealthy services
CREATE INDEX idx_service_health_state ON service_health(state) WHERE state != 'healthy';

-- Add RLS policies
ALTER TABLE service_health ENABLE ROW LEVEL SECURITY;

-- Users can read their workspace's service health
CREATE POLICY "Users can read their workspace service health"
  ON service_health FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id::TEXT FROM workspace_members
      WHERE user_id = auth.uid()
    )
  );

-- Only admins/owners can manage service health (for manual resets)
CREATE POLICY "Admins can manage their workspace service health"
  ON service_health FOR ALL
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id::TEXT FROM workspace_members
      WHERE user_id = auth.uid()
      AND role IN ('ADMIN', 'OWNER')
    )
  );

-- Comment on table for documentation
COMMENT ON TABLE service_health IS 'Tracks external service health state for circuit breaker pattern. Maps to Resilience4j states: healthy=CLOSED, degraded=HALF_OPEN, unavailable=OPEN.';

COMMENT ON COLUMN service_health.state IS 'Circuit breaker state: healthy (normal), degraded (testing recovery), unavailable (failing fast)';
COMMENT ON COLUMN service_health.consecutive_failures IS 'Number of consecutive failures. Resets to 0 on success.';
COMMENT ON COLUMN service_health.circuit_opened_at IS 'When circuit transitioned to unavailable. Used to calculate recovery timeout.';

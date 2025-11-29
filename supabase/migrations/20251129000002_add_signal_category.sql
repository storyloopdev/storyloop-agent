-- Add category column to agent_signals table
-- Separates operational events from application logs

-- Add category column
ALTER TABLE agent_signals ADD COLUMN category TEXT;

-- Backfill existing data: 'log' type signals are logs, everything else is an event
UPDATE agent_signals SET category = CASE
  WHEN signal_type = 'log' THEN 'log'
  ELSE 'event'
END;

-- Create index for efficient filtering by category
CREATE INDEX idx_agent_signals_category ON agent_signals(category);

-- Create composite index for common query patterns
CREATE INDEX idx_agent_signals_workspace_category ON agent_signals(workspace_id, category);

/**
 * Application-wide constants
 *
 * This file centralizes magic numbers and configuration values used throughout
 * the application to improve maintainability and avoid scattered hardcoded values.
 */

// ============================================================================
// AGENT CONFIGURATION
// ============================================================================

/**
 * Default concurrency level for background agents
 * Controls how many jobs an agent processes in parallel
 */
export const AGENT_DEFAULT_CONCURRENCY = 3

/**
 * Threshold for marking agents as stale/offline (in milliseconds)
 * If an agent hasn't sent a heartbeat within this time, it's considered offline
 */
export const STALE_AGENT_THRESHOLD_MS = 5 * 60 * 1000 // 5 minutes

// ============================================================================
// GAMIFICATION / POINTS
// ============================================================================

/**
 * Default points awarded per suggestion vote
 */
export const DEFAULT_SUGGESTION_VOTE_POINTS = 1

/**
 * Default points awarded when a suggestion is approved
 */
export const DEFAULT_SUGGESTION_APPROVAL_POINTS = 10

/**
 * Default bonus points for being the first approver
 */
export const DEFAULT_FIRST_APPROVAL_BONUS = 5

/**
 * Default number of approvals required for a suggestion to be accepted
 */
export const DEFAULT_APPROVAL_THRESHOLD = 3

// ============================================================================
// AZURE DEVOPS INTEGRATION
// ============================================================================

/**
 * Number of work items to fetch per API batch request
 * ADO API has limits, so we fetch in batches
 */
export const ADO_BATCH_SIZE = 200

/**
 * Maximum number of retry attempts for failed ADO API requests
 */
export const ADO_MAX_RETRIES = 3

// ============================================================================
// BACKGROUND JOBS
// ============================================================================

/**
 * Default maximum number of retry attempts for failed background jobs
 */
export const JOB_MAX_ATTEMPTS = 3

/**
 * Base delay for exponential backoff retry logic (in milliseconds)
 */
export const JOB_RETRY_BASE_DELAY_MS = 1000

/**
 * Maximum delay cap for exponential backoff (in milliseconds)
 */
export const JOB_RETRY_MAX_DELAY_MS = 60_000 // 1 minute

/**
 * Lock timeout for background jobs (in milliseconds)
 * Jobs locked longer than this are considered stale and released
 */
export const JOB_LOCK_TIMEOUT_MS = 5 * 60 * 1000 // 5 minutes

// ============================================================================
// WORKER CONFIGURATION
// ============================================================================

/**
 * Default polling interval for workers checking for new jobs (in milliseconds)
 */
export const WORKER_POLL_INTERVAL_MS = 5000 // 5 seconds

/**
 * Default heartbeat interval for workers (in milliseconds)
 */
export const WORKER_HEARTBEAT_INTERVAL_MS = 30_000 // 30 seconds

/**
 * Worker config refresh interval (in milliseconds)
 * How often workers check for configuration changes
 */
export const WORKER_CONFIG_REFRESH_INTERVAL_MS = 30_000 // 30 seconds

// ============================================================================
// RATE LIMITING
// ============================================================================

/**
 * OpenAI default max tokens per minute
 */
export const OPENAI_DEFAULT_MAX_TOKENS_PER_MINUTE = 90_000

/**
 * OpenAI default max requests per minute
 */
export const OPENAI_DEFAULT_MAX_REQUESTS_PER_MINUTE = 60

/**
 * OpenAI default max cost per hour (in USD)
 */
export const OPENAI_DEFAULT_MAX_COST_PER_HOUR = 5.0

/**
 * OpenAI default cost per 1K tokens (in USD)
 */
export const OPENAI_DEFAULT_TOKEN_COST_PER_1K = 0.06

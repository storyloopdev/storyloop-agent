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

// ============================================================================
// SCHEDULE INTERVALS (Worker Settings UI)
// ============================================================================

/** 10 seconds in milliseconds */
export const SCHEDULE_10_SECONDS_MS = 10_000

/** 30 seconds in milliseconds */
export const SCHEDULE_30_SECONDS_MS = 30_000

/** 1 minute in milliseconds */
export const SCHEDULE_1_MINUTE_MS = 60_000

/** 5 minutes in milliseconds */
export const SCHEDULE_5_MINUTES_MS = 300_000

/** 15 minutes in milliseconds */
export const SCHEDULE_15_MINUTES_MS = 900_000

/** 1 hour in milliseconds */
export const SCHEDULE_1_HOUR_MS = 3_600_000

/** 6 hours in milliseconds */
export const SCHEDULE_6_HOURS_MS = 21_600_000

/** 8 hours in milliseconds */
export const SCHEDULE_8_HOURS_MS = 28_800_000

/** 24 hours in milliseconds */
export const SCHEDULE_24_HOURS_MS = 86_400_000

// ============================================================================
// UI FEEDBACK DURATIONS
// ============================================================================

/**
 * Duration to show "copied" feedback after clipboard operations (in milliseconds)
 */
export const COPY_FEEDBACK_DURATION_MS = 2_000

/**
 * Duration to show auth error messages before clearing (in milliseconds)
 */
export const AUTH_ERROR_DISPLAY_DURATION_MS = 3_000

/**
 * Delay before redirecting after onboarding completion (in milliseconds)
 */
export const ONBOARDING_COMPLETION_DELAY_MS = 5_000

/**
 * Delay before redirecting after invitation acceptance (in milliseconds)
 */
export const INVITATION_REDIRECT_DELAY_MS = 2_000

// ============================================================================
// REQUEST TIMEOUTS
// ============================================================================

/**
 * Timeout for health check requests (in milliseconds)
 */
export const HEALTH_CHECK_TIMEOUT_MS = 10_000

/**
 * Timeout for suggestion API requests (in milliseconds)
 */
export const SUGGESTION_REQUEST_TIMEOUT_MS = 10_000

// ============================================================================
// PAGINATION DEFAULTS
// ============================================================================

/**
 * Default page size for paginated queries
 */
export const DEFAULT_PAGE_SIZE = 20

/**
 * Page size for log viewer queries
 */
export const PAGE_SIZE_LOGS = 20

/**
 * Page size for leaderboard queries
 */
export const PAGE_SIZE_LEADERBOARD = 100

/**
 * Page size for background job queries
 */
export const PAGE_SIZE_JOBS = 50

// ============================================================================
// VALIDATION LIMITS
// ============================================================================

/** Maximum length for organization/project names */
export const MAX_ORG_NAME_LENGTH = 100

/** Minimum length for PAT tokens */
export const MIN_PAT_TOKEN_LENGTH = 52

/** Maximum length for PAT tokens */
export const MAX_PAT_TOKEN_LENGTH = 200

/** Minimum length for API keys */
export const MIN_API_KEY_LENGTH = 20

/** Maximum length for API keys */
export const MAX_API_KEY_LENGTH = 128

/** Minimum length for passwords */
export const MIN_PASSWORD_LENGTH = 8

/** Maximum length for passwords */
export const MAX_PASSWORD_LENGTH = 100

/** Minimum length for workspace names */
export const MIN_WORKSPACE_NAME_LENGTH = 2

/** Maximum length for workspace names */
export const MAX_WORKSPACE_NAME_LENGTH = 100

/** Maximum length for user display names */
export const MAX_NAME_LENGTH = 100

/** Maximum length for usernames */
export const MAX_USERNAME_LENGTH = 100

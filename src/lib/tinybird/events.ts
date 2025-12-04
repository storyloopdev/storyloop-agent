/**
 * Tinybird Event Ingestion
 *
 * Server-side helper for sending analytics events to Tinybird.
 * Events are fire-and-forget to avoid blocking user actions.
 *
 * Uses CSV format via /v0/datasources endpoint for compatibility
 * with datasources that don't have JSONPaths defined.
 */

const TINYBIRD_HOST = process.env.NEXT_PUBLIC_TINYBIRD_HOST

interface VoteEvent {
  workspace_id: string
  user_id: string
  candidate_id: string
  field_type: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
  resolution: 'YES' | 'NO'
  suggestion_score?: number | null
  time_spent_ms?: number | null
  session_id?: string | null
}

/**
 * Escapes a CSV field value to prevent CSV injection.
 * Per OWASP: escape quotes by doubling them and wrap in quotes.
 *
 * @param value - The value to escape (can be string, number, null, undefined)
 * @returns Properly escaped CSV field
 */
function escapeCsvValue(value: string | number | null | undefined): string {
  // Handle null/undefined
  if (value === null || value === undefined) {
    return ''
  }

  // Convert to string
  const str = value.toString()

  // Escape double quotes by doubling them
  const escaped = str.replace(/"/g, '""')

  // Always wrap in quotes for safety (prevents formula injection and handles commas/newlines)
  return `"${escaped}"`
}

/**
 * Convert an event object to CSV row.
 * Column order must match schema: timestamp, event_id, workspace_id, user_id,
 * candidate_id, field_type, resolution, suggestion_score, time_spent_ms, session_id
 */
function eventToCsvRow(event: VoteEvent, timestamp: string, eventId: string): string {
  const values = [
    escapeCsvValue(timestamp),
    escapeCsvValue(eventId),
    escapeCsvValue(event.workspace_id),
    escapeCsvValue(event.user_id),
    escapeCsvValue(event.candidate_id),
    escapeCsvValue(event.field_type),
    escapeCsvValue(event.resolution),
    escapeCsvValue(event.suggestion_score),
    escapeCsvValue(event.time_spent_ms),
    escapeCsvValue(event.session_id),
  ]
  return values.join(',')
}

interface TinybirdEvent {
  timestamp?: string
  event_id?: string
  [key: string]: unknown
}

/**
 * Send a single event to Tinybird using NDJSON format.
 * Fire-and-forget - logs errors but doesn't throw.
 *
 * NOTE: Only works with datasources that have JSONPaths defined.
 * For CSV-type datasources (like vote_events), use trackVoteEvent() instead.
 */
export async function sendTinybirdEvent(
  datasource: string,
  event: TinybirdEvent
): Promise<void> {
  if (!TINYBIRD_HOST || !process.env.TINYBIRD_ADMIN_TOKEN) {
    // Tinybird not configured - skip silently in development
    if (process.env.NODE_ENV === 'development') {
      console.debug('[Tinybird] Not configured, skipping event:', datasource)
    }
    return
  }

  const eventWithDefaults = {
    timestamp: new Date().toISOString(),
    event_id: crypto.randomUUID(),
    ...event,
  }

  try {
    const response = await fetch(
      `${TINYBIRD_HOST}/v0/datasources?name=${datasource}&mode=append`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
          'Content-Type': 'application/x-ndjson',
        },
        body: JSON.stringify(eventWithDefaults),
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[Tinybird] Ingest failed for ${datasource}:`, errorText)
    }
  } catch (error) {
    // Log but don't throw - analytics shouldn't break user flows
    console.error('[Tinybird] Event send failed:', error)
  }
}

/**
 * Send multiple events to Tinybird in NDJSON format.
 * More efficient for batch operations.
 *
 * NOTE: Only works with datasources that have JSONPaths defined.
 * Currently used for: ai_usage_events
 */
export async function sendTinybirdEvents(
  datasource: string,
  events: TinybirdEvent[]
): Promise<void> {
  if (!TINYBIRD_HOST || !process.env.TINYBIRD_ADMIN_TOKEN) {
    return
  }

  if (events.length === 0) return

  // NDJSON format for batch ingestion
  const ndjson = events
    .map((e) =>
      JSON.stringify({
        timestamp: new Date().toISOString(),
        event_id: crypto.randomUUID(),
        ...e,
      })
    )
    .join('\n')

  try {
    const response = await fetch(
      `${TINYBIRD_HOST}/v0/datasources?name=${datasource}&mode=append`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
          'Content-Type': 'application/x-ndjson',
        },
        body: ndjson,
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[Tinybird] Batch ingest failed for ${datasource}:`, errorText)
    }
  } catch (error) {
    console.error('[Tinybird] Batch send failed:', error)
  }
}

/**
 * Track a vote event to Tinybird analytics.
 * Uses CSV format (no header) - column order defined in eventToCsvRow().
 * Call this from vote server actions after persisting to Supabase.
 */
export async function trackVoteEvent(event: VoteEvent): Promise<void> {
  if (!TINYBIRD_HOST || !process.env.TINYBIRD_ADMIN_TOKEN) {
    if (process.env.NODE_ENV === 'development') {
      console.debug('[Tinybird] Not configured, skipping vote event')
    }
    return
  }

  const timestamp = new Date().toISOString().replace('T', ' ').replace('Z', '')
  const eventId = crypto.randomUUID()
  const csvRow = eventToCsvRow(event, timestamp, eventId)

  try {
    const response = await fetch(
      `${TINYBIRD_HOST}/v0/datasources?name=vote_events&mode=append`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.TINYBIRD_ADMIN_TOKEN}`,
          'Content-Type': 'text/csv',
        },
        body: csvRow,
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[Tinybird] Vote event ingest failed:', errorText)
    }
  } catch (error) {
    console.error('[Tinybird] Vote event send failed:', error)
  }
}

// AI Usage Event Types
interface AIUsageEvent {
  workspace_id: string
  candidate_id?: string | null
  model_deployment: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  latency_ms: number
  status: 'success' | 'error'
  error_type?: string | null
}

/**
 * Track an AI usage event to Tinybird analytics.
 * Call this from SuggestionService after OpenAI API calls.
 *
 * NOTE: Requires ai_usage_events datasource with JSONPaths to be deployed.
 * Currently not in use.
 */
export async function trackAIUsageEvent(event: AIUsageEvent): Promise<void> {
  await sendTinybirdEvent('ai_usage_events', event as unknown as TinybirdEvent)
}

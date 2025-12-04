/**
 * Analytics API Types
 *
 * Type definitions for Tinybird analytics responses.
 */

// Date range presets for analytics queries
export type DateRange = '7D' | '14D' | '30D' | '90D' | 'ALL'

export function getDateRangeStart(range: DateRange): string {
  const now = new Date()
  const days = {
    '7D': 7,
    '14D': 14,
    '30D': 30,
    '90D': 90,
    ALL: 365 * 5, // 5 years
  }

  const start = new Date(now.getTime() - days[range] * 24 * 60 * 60 * 1000)
  // Tinybird DateTime expects format: "YYYY-MM-DD HH:MM:SS"
  return start.toISOString().replace('T', ' ').split('.')[0]
}

// Quality trend data point
export interface QualityTrendPoint {
  date: string
  accepted: number
  rejected: number
  total: number
  acceptance_rate: number
}

// Field breakdown data
export interface FieldBreakdown {
  field_type: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'
  accepted: number
  rejected: number
  total: number
  acceptance_rate: number
}

// User engagement data
export interface UserEngagement {
  user_id: string
  total_reviews: number
  yes_votes: number
  no_votes: number
  acceptance_rate: number
  first_review: string
  last_review: string
  active_days: number
}

// Analytics summary
export interface AnalyticsSummary {
  total_reviews: number
  accepted: number
  rejected: number
  acceptance_rate: number
  unique_reviewers: number
  candidates_reviewed: number
}

// Tinybird response wrapper
export interface TinybirdResponse<T> {
  data: T[]
  meta?: Array<{ name: string; type: string }>
  rows?: number
  statistics?: {
    elapsed: number
    rows_read: number
    bytes_read: number
  }
}

// AI usage summary (for operations dashboard)
export interface AIUsageSummary {
  total_requests: number
  successful_requests: number
  failed_requests: number
  total_prompt_tokens: number
  total_completion_tokens: number
  total_tokens: number
  avg_latency_ms: number
  p95_latency_ms: number
  candidates_processed: number
}

// AI usage trend data point
export interface AIUsageTrendPoint {
  date: string
  requests: number
  successful: number
  failed: number
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  avg_latency_ms: number
}

// Active users trend data point
export interface ActiveUsersTrendPoint {
  date: string
  unique_users: number
  total_reviews: number
}

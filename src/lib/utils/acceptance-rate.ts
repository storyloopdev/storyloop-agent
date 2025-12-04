/**
 * Acceptance Rate Utilities
 *
 * Centralized thresholds and color mapping for acceptance rate display.
 * Used across analytics, review stats, and leaderboard components.
 */

export const ACCEPTANCE_THRESHOLDS = {
  good: 80,
  warning: 60,
} as const

export type AcceptanceStatus = 'good' | 'warning' | 'poor'

/**
 * Get status classification for an acceptance rate
 */
export function getAcceptanceStatus(rate: number): AcceptanceStatus {
  if (rate >= ACCEPTANCE_THRESHOLDS.good) return 'good'
  if (rate >= ACCEPTANCE_THRESHOLDS.warning) return 'warning'
  return 'poor'
}

/**
 * Get Tailwind text color class for acceptance rate
 */
export function getAcceptanceRateColor(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'text-emerald-600 dark:text-emerald-400',
    warning: 'text-amber-600 dark:text-amber-400',
    poor: 'text-red-600 dark:text-red-400',
  }[status]
}

/**
 * Get MetricCard variant for acceptance rate
 */
export function getAcceptanceVariant(
  rate: number
): 'success' | 'warning' | 'error' | 'neutral' {
  if (rate >= ACCEPTANCE_THRESHOLDS.good) return 'success'
  if (rate >= ACCEPTANCE_THRESHOLDS.warning) return 'warning'
  if (rate >= 0) return 'error'
  return 'neutral'
}

/**
 * Get HSL color string for charts
 */
export function getAcceptanceChartColor(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'hsl(160, 60%, 45%)', // emerald
    warning: 'hsl(38, 92%, 50%)', // amber
    poor: 'hsl(0, 72%, 51%)', // red
  }[status]
}

/**
 * Get Tailwind background color class for acceptance rate
 */
export function getAcceptanceBgColor(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'bg-emerald-500',
    warning: 'bg-amber-500',
    poor: 'bg-red-500',
  }[status]
}

/**
 * Get Tailwind text color class (brighter, for dark backgrounds)
 */
export function getAcceptanceRateColorBright(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'text-emerald-400',
    warning: 'text-amber-400',
    poor: 'text-red-400',
  }[status]
}

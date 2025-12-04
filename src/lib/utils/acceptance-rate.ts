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
 * Get Tailwind text color class for acceptance rate (warm-shifted palette)
 */
export function getAcceptanceRateColor(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'text-[oklch(0.60_0.12_140)]',  // Darker warm sage for text contrast
    warning: 'text-[oklch(0.65_0.11_60)]', // Darker amber-peachy
    poor: 'text-[oklch(0.55_0.18_35)]',    // Darker coral-red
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
 * Get OKLch color string for charts (warm-shifted palette)
 */
export function getAcceptanceChartColor(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'oklch(0.70 0.12 140)',  // Warm sage
    warning: 'oklch(0.75 0.11 60)', // Soft amber-peachy
    poor: 'oklch(0.65 0.18 35)',    // Warm coral-red
  }[status]
}

/**
 * Get Tailwind background color class for acceptance rate (warm-shifted palette)
 */
export function getAcceptanceBgColor(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'bg-[oklch(0.70_0.12_140)]/10',  // Warm sage with 10% opacity
    warning: 'bg-[oklch(0.75_0.11_60)]/10', // Soft amber-peachy
    poor: 'bg-[oklch(0.65_0.18_35)]/10',    // Warm coral-red
  }[status]
}

/**
 * Get Tailwind text color class (brighter, for dark backgrounds, warm-shifted palette)
 */
export function getAcceptanceRateColorBright(rate: number): string {
  const status = getAcceptanceStatus(rate)
  return {
    good: 'text-[oklch(0.70_0.12_140)]',  // Warm sage
    warning: 'text-[oklch(0.75_0.11_60)]', // Soft amber-peachy
    poor: 'text-[oklch(0.65_0.18_35)]',    // Warm coral-red
  }[status]
}

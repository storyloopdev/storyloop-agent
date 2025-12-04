/**
 * Trend Calculation Utilities
 *
 * Centralized logic for calculating trend direction and magnitude
 * by comparing first half to second half of time series data.
 */

export type TrendDirection = 'up' | 'down' | 'neutral'

export interface TrendResult {
  direction: TrendDirection
  value: number
}

/**
 * Calculate trend by comparing first half average to second half average.
 *
 * @param data Array of data points (most recent first)
 * @param getValue Function to extract numeric value from each data point
 * @param threshold Minimum difference to consider non-neutral (default: 1)
 */
export function calculateTrend<T>(
  data: T[],
  getValue: (item: T) => number,
  threshold = 1
): TrendResult {
  if (!data || data.length < 2) {
    return { direction: 'neutral', value: 0 }
  }

  const mid = Math.floor(data.length / 2)
  const firstHalf = data.slice(0, mid)
  const secondHalf = data.slice(mid)

  const firstAvg =
    firstHalf.reduce((sum, d) => sum + getValue(d), 0) / firstHalf.length
  const secondAvg =
    secondHalf.reduce((sum, d) => sum + getValue(d), 0) / secondHalf.length

  // For data sorted newest-first: firstHalf is recent, secondHalf is older
  // So positive diff (recent > older) means improving = "up"
  const diff = firstAvg - secondAvg
  const value = Math.round(Math.abs(diff))

  if (Math.abs(diff) < threshold) {
    return { direction: 'neutral', value: 0 }
  }

  return {
    direction: diff > 0 ? 'up' : 'down',
    value,
  }
}

/**
 * Generate insight text from trend data
 */
export function getTrendInsight<T>(
  data: T[],
  getValue: (item: T) => number,
  metric = 'Quality'
): string | undefined {
  const { direction, value } = calculateTrend(data, getValue, 2)

  if (direction === 'neutral') {
    return `${metric} has been stable over this period`
  }

  if (direction === 'up') {
    return `${metric} improving — up ${value}% compared to earlier in the period`
  }

  return `${metric} declining — down ${value}% compared to earlier in the period`
}

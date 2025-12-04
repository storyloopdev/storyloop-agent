import * as React from 'react'
import { cn } from '@shared/utils'

export type ActivityType = 'heartbeat' | 'task' | 'error'

export interface ActivityPoint {
  time: Date
  type: ActivityType
}

export interface ActivityLineProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Array of activity points with timestamps and types */
  data: ActivityPoint[]
  /** Time range to display */
  range?: '1h' | '6h' | '24h'
  /** Height of the visualization in pixels */
  height?: number
  /** Number of time buckets to divide the range into */
  buckets?: number
}

interface Bucket {
  count: number
  hasError: boolean
  maxCount: number
}

/**
 * Aggregates activity points into time buckets
 */
function aggregateIntoBuckets(
  data: ActivityPoint[],
  range: '1h' | '6h' | '24h',
  bucketCount: number
): Bucket[] {
  const rangeMs = {
    '1h': 60 * 60 * 1000,
    '6h': 6 * 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
  }[range]

  const now = Date.now()
  const startTime = now - rangeMs
  const bucketSize = rangeMs / bucketCount

  // Initialize buckets
  const buckets: { count: number; hasError: boolean }[] = Array.from(
    { length: bucketCount },
    () => ({ count: 0, hasError: false })
  )

  // Fill buckets with data
  for (const point of data) {
    const pointTime = point.time.getTime()
    if (pointTime < startTime || pointTime > now) continue

    const bucketIndex = Math.min(
      Math.floor((pointTime - startTime) / bucketSize),
      bucketCount - 1
    )

    buckets[bucketIndex].count++
    if (point.type === 'error') {
      buckets[bucketIndex].hasError = true
    }
  }

  // Find max count for normalization
  const maxCount = Math.max(...buckets.map((b) => b.count), 1)

  return buckets.map((b) => ({ ...b, maxCount }))
}

/**
 * ActivityLine - A density bar visualization for agent activity
 *
 * Shows vertical bars of varying height representing activity intensity
 * over a time period. Similar to GitHub contribution graphs.
 */
const ActivityLine = React.forwardRef<HTMLDivElement, ActivityLineProps>(
  (
    {
      className,
      data,
      range = '24h',
      height = 24,
      buckets: bucketCount = 48,
      ...props
    },
    ref
  ) => {
    const buckets = React.useMemo(
      () => aggregateIntoBuckets(data, range, bucketCount),
      [data, range, bucketCount]
    )

    const rangeLabel = {
      '1h': 'last hour',
      '6h': 'last 6 hours',
      '24h': 'last 24 hours',
    }[range]

    return (
      <div
        ref={ref}
        className={cn('w-full', className)}
        role="img"
        aria-label={`Agent activity over ${rangeLabel}: ${data.length} events`}
        {...props}
      >
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className="overflow-visible"
        >
          {buckets.map((bucket, index) => {
            const x = (index / bucketCount) * 100
            const barWidthPercent = 100 / bucketCount - 0.5

            // Baseline height for empty buckets (shows "no activity" as neutral)
            const baselineHeight = 2

            // Activity height (scaled by count, minimum visible height when there's data)
            const activityHeight =
              bucket.count > 0
                ? Math.max((bucket.count / bucket.maxCount) * height * 0.85, 4)
                : 0

            // Colors aligned with design system (slightly muted, not primary)
            // Using -400 variants for a softer, more professional look
            const fillColor = bucket.hasError
              ? '#f87171' // red-400: errors
              : bucket.count > 0
                ? '#4ade80' // green-400: activity
                : '#d4d4d4' // neutral-300: no activity

            // Use activity height if present, otherwise show baseline
            const barHeight = activityHeight > 0 ? activityHeight : baselineHeight

            return (
              <rect
                key={index}
                x={`${x}%`}
                y={height - barHeight}
                width={`${barWidthPercent}%`}
                height={barHeight}
                fill={fillColor}
              />
            )
          })}
        </svg>
      </div>
    )
  }
)
ActivityLine.displayName = 'ActivityLine'

export { ActivityLine }

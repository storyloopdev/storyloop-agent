'use client'

import { cn } from '@/lib/utils'
import { dividerPaths, statusColors, animationSpeeds, type HeartbeatStatus } from './heartbeat-paths'

interface HeartbeatDividerProps {
  status: HeartbeatStatus
  /**
   * Width of the divider (default: 100%)
   */
  width?: string | number
  /**
   * Height of the divider (default: 1.25rem / 20px)
   */
  height?: string | number
  className?: string
}

/**
 * Full-width heartbeat timeline divider
 *
 * Features:
 * - Repeating ECG-style pattern that stretches across the full width
 * - Animated stroke for online/warning states
 * - Replaces traditional horizontal dividers (border-t) with visual interest
 * - Configurable sizing via width/height props
 */
export function HeartbeatDivider({
  status,
  width = '100%',
  height = '1.25rem',
  className
}: HeartbeatDividerProps) {
  const shouldAnimate = status === 'online' || status === 'warning'
  const animationDuration = animationSpeeds[status]
  const animationTiming = status === 'online' ? 'ease-in-out' : 'linear'

  return (
    <div
      className={cn('my-2', className)}
      style={{ width, height }}
    >
      <svg
        viewBox="0 0 400 20"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <path
          d={dividerPaths[status]}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={statusColors[status]}
          style={{
            opacity: shouldAnimate ? undefined : 1,
          }}
        >
          {shouldAnimate && (
            <animate
              attributeName="opacity"
              values="0.6;1;0.6"
              dur={animationDuration}
              repeatCount="indefinite"
            />
          )}
        </path>
      </svg>
    </div>
  )
}

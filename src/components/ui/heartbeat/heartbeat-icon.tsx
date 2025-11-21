'use client'

import { cn } from '@/lib/utils'
import { iconPaths, statusColors, animationSpeeds, type HeartbeatStatus } from './heartbeat-paths'

interface HeartbeatIconProps {
  status: HeartbeatStatus
  /**
   * Width of the icon (default: 4rem / 64px)
   */
  width?: string | number
  /**
   * Height of the icon (default: 2rem / 32px)
   */
  height?: string | number
  className?: string
}

/**
 * Compact heartbeat status icon with ECG-style visualization
 *
 * Features:
 * - Animated heartbeat line for online/warning states
 * - Pulsing dot indicator for online status
 * - Configurable sizing via width/height props
 */
export function HeartbeatIcon({
  status,
  width = '4rem',
  height = '2rem',
  className
}: HeartbeatIconProps) {
  const shouldAnimate = status === 'online' || status === 'warning'
  const animationDuration = animationSpeeds[status]
  const animationTiming = status === 'online' ? 'ease-in-out' : 'linear'

  return (
    <div
      className={cn('relative overflow-hidden', className)}
      style={{ width, height }}
    >
      <svg
        viewBox="0 0 70 40"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        {/* Heartbeat line */}
        <path
          d={iconPaths[status]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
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

        {/* Pulsing dot for online status */}
        {status === 'online' && (
          <circle
            cx="14"
            cy="30"
            r="1.5"
            fill="currentColor"
            className={statusColors[status]}
          >
            <animate
              attributeName="opacity"
              values="0.3;1;0.3"
              dur="2s"
              repeatCount="indefinite"
            />
          </circle>
        )}
      </svg>
    </div>
  )
}

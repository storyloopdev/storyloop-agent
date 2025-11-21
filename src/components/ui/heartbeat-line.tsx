'use client'

import { cn } from '@/lib/utils'

export type HeartbeatStatus = 'online' | 'warning' | 'offline' | 'not_installed'

interface HeartbeatLineProps {
  status: HeartbeatStatus
  className?: string
  /**
   * Use as a full-width divider (replaces border-t)
   */
  asDivider?: boolean
}

export function HeartbeatLine({ status, className, asDivider = false }: HeartbeatLineProps) {
  // Full-width pattern for divider mode (repeating pattern with visible peaks)
  const dividerPathData = {
    online: 'M0,10 L35,10 L38,2 L40,18 L42,0 L44,10 L79,10 L82,2 L84,18 L86,0 L88,10 L123,10 L126,2 L128,18 L130,0 L132,10 L167,10 L170,2 L172,18 L174,0 L176,10 L211,10 L214,2 L216,18 L218,0 L220,10 L255,10 L258,2 L260,18 L262,0 L264,10 L299,10 L302,2 L304,18 L306,0 L308,10 L343,10 L346,2 L348,18 L350,0 L352,10 L387,10 L390,2 L392,18 L394,0 L396,10 L400,10',
    warning: 'M0,10 L55,10 L58,4 L60,16 L62,10 L117,10 L120,4 L122,16 L124,10 L179,10 L182,4 L184,16 L186,10 L241,10 L244,4 L246,16 L248,10 L303,10 L306,4 L308,16 L310,10 L365,10 L368,4 L370,16 L372,10 L400,10',
    offline: 'M0,10 L400,10',
    not_installed: 'M0,10 L400,10'
  }

  // Compact pattern for icon mode
  const iconPathData = {
    online: 'M0,20 L10,20 L12,10 L14,30 L16,5 L18,20 L28,20 L30,20 L32,10 L34,30 L36,5 L38,20 L48,20 L50,20 L52,10 L54,30 L56,5 L58,20 L70,20',
    warning: 'M0,20 L15,20 L17,12 L19,28 L21,20 L35,20 L50,20 L52,12 L54,28 L56,20 L70,20',
    offline: 'M0,20 L70,20',
    not_installed: 'M0,20 L70,20'
  }

  const colors = {
    online: 'text-green-500',
    warning: 'text-yellow-500',
    offline: 'text-neutral-300',
    not_installed: 'text-neutral-200'
  }

  const animationSpeed = {
    online: '2s',
    warning: '3s',
    offline: 'none',
    not_installed: 'none'
  }

  const shouldAnimate = status === 'online' || status === 'warning'

  if (asDivider) {
    return (
      <div className={cn('w-full h-5 my-2', className)}>
        <svg
          viewBox="0 0 400 20"
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          <path
            d={dividerPathData[status]}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn(
              colors[status],
              shouldAnimate && 'animate-pulse'
            )}
            style={{
              animationDuration: animationSpeed[status],
              animationTimingFunction: status === 'online' ? 'ease-in-out' : 'linear'
            }}
          />
        </svg>
      </div>
    )
  }

  // Icon mode (original compact version)
  return (
    <div className={cn('relative w-16 h-8 overflow-hidden', className)}>
      <svg
        viewBox="0 0 70 40"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <path
          d={iconPathData[status]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            colors[status],
            shouldAnimate && 'animate-pulse'
          )}
          style={{
            animationDuration: animationSpeed[status],
            animationTimingFunction: status === 'online' ? 'ease-in-out' : 'linear'
          }}
        />

        {/* Pulsing dot for online status */}
        {status === 'online' && (
          <circle
            cx="14"
            cy="30"
            r="1.5"
            fill="currentColor"
            className={colors[status]}
            opacity="0.6"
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

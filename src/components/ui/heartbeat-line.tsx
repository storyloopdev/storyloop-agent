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
  // Full-width pattern for divider mode (repeating pattern)
  const dividerPathData = {
    online: 'M0,1 L20,1 L22,0.4 L24,1.6 L26,0.2 L28,1 L48,1 L50,1 L52,0.4 L54,1.6 L56,0.2 L58,1 L78,1 L80,1 L82,0.4 L84,1.6 L86,0.2 L88,1 L108,1 L110,1 L112,0.4 L114,1.6 L116,0.2 L118,1 L138,1 L140,1 L142,0.4 L144,1.6 L146,0.2 L148,1 L168,1 L170,1 L172,0.4 L174,1.6 L176,0.2 L178,1 L198,1 L200,1 L202,0.4 L204,1.6 L206,0.2 L208,1 L228,1 L230,1 L232,0.4 L234,1.6 L236,0.2 L238,1 L258,1 L260,1 L262,0.4 L264,1.6 L266,0.2 L268,1 L288,1 L290,1 L292,0.4 L294,1.6 L296,0.2 L298,1 L318,1 L320,1 L322,0.4 L324,1.6 L326,0.2 L328,1 L348,1 L350,1 L352,0.4 L354,1.6 L356,0.2 L358,1 L378,1 L380,1 L382,0.4 L384,1.6 L386,0.2 L388,1 L400,1',
    warning: 'M0,1 L30,1 L32,0.6 L34,1.4 L36,1 L66,1 L96,1 L98,0.6 L100,1.4 L102,1 L132,1 L162,1 L164,0.6 L166,1.4 L168,1 L198,1 L228,1 L230,0.6 L232,1.4 L234,1 L264,1 L294,1 L296,0.6 L298,1.4 L300,1 L330,1 L360,1 L362,0.6 L364,1.4 L366,1 L400,1',
    offline: 'M0,1 L400,1',
    not_installed: 'M0,1 L400,1'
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
      <div className={cn('w-full h-[2px] my-2', className)}>
        <svg
          viewBox="0 0 400 2"
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          <path
            d={dividerPathData[status]}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.4"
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

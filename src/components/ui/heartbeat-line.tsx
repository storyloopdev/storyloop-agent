'use client'

import { cn } from '@/lib/utils'

export type HeartbeatStatus = 'online' | 'warning' | 'offline' | 'not_installed'

interface HeartbeatLineProps {
  status: HeartbeatStatus
  className?: string
}

export function HeartbeatLine({ status, className }: HeartbeatLineProps) {
  const pathData = {
    online: 'M0,20 L10,20 L12,10 L14,30 L16,5 L18,20 L28,20 L30,20 L32,10 L34,30 L36,5 L38,20 L48,20 L50,20 L52,10 L54,30 L56,5 L58,20 L70,20',
    warning: 'M0,20 L15,20 L17,12 L19,28 L21,20 L35,20 L50,20 L52,12 L54,28 L56,20 L70,20',
    offline: 'M0,20 L70,20',
    not_installed: 'M0,20 L70,20'
  }

  const colors = {
    online: 'text-green-500',
    warning: 'text-yellow-500',
    offline: 'text-destructive',
    not_installed: 'text-muted-foreground'
  }

  const animationSpeed = {
    online: '2s',
    warning: '3s',
    offline: 'none',
    not_installed: 'none'
  }

  const shouldAnimate = status === 'online' || status === 'warning'

  return (
    <div className={cn('relative w-16 h-8 overflow-hidden', className)}>
      <svg
        viewBox="0 0 70 40"
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        <path
          d={pathData[status]}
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

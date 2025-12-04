'use client'

import { cn } from '@/lib/utils'
import { Flame } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/tooltip'

interface StreakIndicatorProps {
  currentStreak: number
  className?: string
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function StreakIndicator({
  currentStreak,
  className,
  showLabel = true,
  size = 'md',
}: StreakIndicatorProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
  }

  const textClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  }

  // Flame color intensifies with streak length
  const flameColor = currentStreak >= 30
    ? 'text-orange-500'
    : currentStreak >= 7
      ? 'text-orange-400'
      : currentStreak >= 3
        ? 'text-amber-400'
        : 'text-muted-foreground'

  if (currentStreak === 0) {
    return null
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              'flex items-center gap-1',
              className
            )}
          >
            <Flame className={cn(sizeClasses[size], flameColor, 'animate-pulse')} />
            {showLabel && (
              <span className={cn(textClasses[size], 'font-medium tabular-nums')}>
                {currentStreak}
              </span>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-sm">
            {currentStreak === 1
              ? 'You started a streak today!'
              : `${currentStreak} day streak! Keep it going!`}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

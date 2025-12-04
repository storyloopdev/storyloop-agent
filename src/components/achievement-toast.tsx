'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Trophy, X } from 'lucide-react'
import { Button } from '@/components/button'

interface Achievement {
  id: string
  achievement_type: string
  achievement_name: string
  achievement_description: string | null
  earned_at: string
}

interface AchievementToastProps {
  achievement: Achievement
  onDismiss?: () => void
  autoHideDuration?: number
}

export function AchievementToast({
  achievement,
  onDismiss,
  autoHideDuration = 5000,
}: AchievementToastProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [isLeaving, setIsLeaving] = useState(false)

  useEffect(() => {
    if (autoHideDuration > 0) {
      const timer = setTimeout(() => {
        handleDismiss()
      }, autoHideDuration)
      return () => clearTimeout(timer)
    }
  }, [autoHideDuration])

  const handleDismiss = () => {
    setIsLeaving(true)
    setTimeout(() => {
      setIsVisible(false)
      onDismiss?.()
    }, 300)
  }

  if (!isVisible) return null

  // Achievement type to emoji/icon mapping
  const getAchievementIcon = (type: string) => {
    if (type.startsWith('STREAK_')) return '🔥'
    if (type.startsWith('REVIEWS_')) return '📊'
    if (type === 'QUALITY_STAR') return '⭐'
    return '🏆'
  }

  return (
    <div
      className={cn(
        'fixed bottom-4 right-4 z-50 max-w-sm',
        'bg-gradient-to-r from-amber-500/10 to-orange-500/10',
        'border border-amber-500/30 rounded-lg shadow-lg',
        'transform transition-all duration-300',
        isLeaving ? 'translate-x-full opacity-0' : 'translate-x-0 opacity-100'
      )}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 text-3xl">
            {getAchievementIcon(achievement.achievement_type)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-medium text-amber-500 uppercase tracking-wide">
                Achievement Unlocked!
              </span>
            </div>
            <h4 className="mt-1 text-sm font-semibold text-foreground">
              {achievement.achievement_name}
            </h4>
            {achievement.achievement_description && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {achievement.achievement_description}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 -mt-1 -mr-1"
            onClick={handleDismiss}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

interface AchievementToastContainerProps {
  achievements: Achievement[]
  onAllDismissed?: () => void
}

export function AchievementToastContainer({
  achievements,
  onAllDismissed,
}: AchievementToastContainerProps) {
  const [displayedAchievements, setDisplayedAchievements] = useState<Achievement[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    if (achievements.length > 0) {
      setDisplayedAchievements(achievements)
      setCurrentIndex(0)
    }
  }, [achievements])

  const handleDismiss = () => {
    if (currentIndex < displayedAchievements.length - 1) {
      setCurrentIndex(prev => prev + 1)
    } else {
      setDisplayedAchievements([])
      setCurrentIndex(0)
      onAllDismissed?.()
    }
  }

  const currentAchievement = displayedAchievements[currentIndex]

  if (!currentAchievement) return null

  return (
    <AchievementToast
      key={currentAchievement.id}
      achievement={currentAchievement}
      onDismiss={handleDismiss}
    />
  )
}

import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Text } from '@/components/typography'
import { Badge } from '@/components/badge'
import { CheckCircle2, Lock, Trophy, Flame, Target, Star, Zap, Award } from 'lucide-react'
import type { AchievementProgress } from '@/lib/api/analytics/server'
import { cn } from '@shared/utils'

interface AchievementsGridContentProps {
  achievements: AchievementProgress[]
  className?: string
}

// Achievement type to icon mapping
const ACHIEVEMENT_ICONS: Record<string, typeof Trophy> = {
  REVIEWS_10: Target,
  REVIEWS_50: Zap,
  REVIEWS_100: Award,
  REVIEWS_500: Trophy,
  STREAK_7: Flame,
  STREAK_30: Flame,
  QUALITY_STAR: Star,
}

// Achievement type to color mapping
const ACHIEVEMENT_COLORS: Record<string, { earned: string; locked: string }> = {
  REVIEWS_10: { earned: 'text-blue-500', locked: 'text-blue-300' },
  REVIEWS_50: { earned: 'text-purple-500', locked: 'text-purple-300' },
  REVIEWS_100: { earned: 'text-amber-500', locked: 'text-amber-300' },
  REVIEWS_500: { earned: 'text-yellow-500', locked: 'text-yellow-300' },
  STREAK_7: { earned: 'text-orange-500', locked: 'text-orange-300' },
  STREAK_30: { earned: 'text-red-500', locked: 'text-red-300' },
  QUALITY_STAR: { earned: 'text-emerald-500', locked: 'text-emerald-300' },
}

/**
 * AchievementsGridContent - Achievement badges display
 *
 * Pure presentation component - receives achievements as props.
 * Loading states are handled by Suspense in the parent.
 */
export function AchievementsGridContent({ achievements, className }: AchievementsGridContentProps) {
  if (achievements.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-base">Your Achievements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex h-[120px] items-center justify-center">
            <Text variant="muted">No achievements available</Text>
          </div>
        </CardContent>
      </Card>
    )
  }

  const earnedCount = achievements.filter(a => a.earned).length

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Your Achievements</CardTitle>
          <Badge variant="secondary">
            {earnedCount}/{achievements.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {achievements.map((achievement) => (
            <AchievementBadge key={achievement.type} achievement={achievement} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function AchievementBadge({ achievement }: { achievement: AchievementProgress }) {
  const Icon = ACHIEVEMENT_ICONS[achievement.type] || Trophy
  const colors = ACHIEVEMENT_COLORS[achievement.type] || {
    earned: 'text-gray-500',
    locked: 'text-gray-300',
  }

  return (
    <div
      className={cn(
        'relative flex flex-col items-center rounded-lg border p-4 text-center transition-all',
        achievement.earned
          ? 'bg-card border-primary/20'
          : 'bg-muted/30 border-muted opacity-75'
      )}
    >
      {/* Status indicator */}
      {achievement.earned ? (
        <CheckCircle2 className="absolute top-2 right-2 h-4 w-4 text-emerald-500" />
      ) : (
        <Lock className="absolute top-2 right-2 h-3 w-3 text-muted-foreground" />
      )}

      {/* Icon */}
      <Icon
        className={cn(
          'h-8 w-8 mb-2',
          achievement.earned ? colors.earned : colors.locked
        )}
      />

      {/* Name */}
      <Text
        variant="strong"
        as="span"
        className={cn(!achievement.earned && 'text-muted-foreground')}
      >
        {achievement.name}
      </Text>

      {/* Description or progress */}
      {achievement.earned ? (
        <Text variant="help" as="span" className="mt-1">
          {formatDate(achievement.earnedAt!)}
        </Text>
      ) : achievement.progress ? (
        <div className="w-full mt-2">
          <div className="flex justify-between mb-1">
            <Text variant="help" as="span">{achievement.progress.current}</Text>
            <Text variant="help" as="span">{achievement.progress.target}</Text>
          </div>
          <div className="h-1.5 w-full rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary/50 transition-all"
              style={{ width: `${achievement.progress.percentage}%` }}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

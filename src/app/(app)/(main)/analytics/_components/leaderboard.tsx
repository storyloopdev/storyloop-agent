import { Text } from '@/components/typography'
import { Inline } from '@/components/layout'
import { Users, Trophy, Medal, TrendingUp } from 'lucide-react'
import type { EnrichedUserEngagement } from '@/lib/api/analytics/server'
import { cn } from '@shared/utils'
import { getAcceptanceRateColor, ACCEPTANCE_THRESHOLDS } from '@/lib/utils/acceptance-rate'

// Visual constants
const RANK_STYLES = {
  gold: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-l-[6px] border-l-amber-500 dark:border-l-amber-400',
    shadow: 'shadow-[inset_-1px_0_0_0] shadow-amber-500/10 dark:shadow-amber-400/10',
    badgeGradient: 'from-amber-400 to-amber-500',
    badgeShadow: 'shadow-md shadow-amber-200/50 dark:shadow-amber-900/30',
    ring: 'ring-amber-400',
    textColor: 'text-amber-700 dark:text-amber-400',
  },
  silver: {
    bg: 'bg-slate-50 dark:bg-slate-800/40',
    border: 'border-l-[5px] border-l-slate-400 dark:border-l-slate-300',
    shadow: 'shadow-[inset_-1px_0_0_0] shadow-slate-400/10 dark:shadow-slate-300/10',
    badgeGradient: 'from-slate-300 to-slate-400',
    badgeShadow: 'shadow-sm shadow-slate-200/60 dark:shadow-slate-800/60',
    ring: 'ring-slate-400',
    textColor: 'text-foreground',
  },
  bronze: {
    bg: 'bg-orange-50 dark:bg-orange-950/40',
    border: 'border-l-[5px] border-l-orange-500 dark:border-l-orange-400',
    shadow: 'shadow-[inset_-1px_0_0_0] shadow-orange-500/10 dark:shadow-orange-400/10',
    badgeGradient: 'from-orange-400 to-orange-500',
    badgeShadow: 'shadow-sm shadow-orange-200/50 dark:shadow-orange-900/30',
    ring: 'ring-orange-400',
    textColor: 'text-foreground',
  },
} as const

const STAT_LABEL_CLASSES = 'text-[10px] uppercase tracking-wider text-muted-foreground font-medium'

interface LeaderboardContentProps {
  users: EnrichedUserEngagement[]
  currentUserId?: string
}

export function LeaderboardContent({
  users,
  currentUserId,
}: LeaderboardContentProps) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border bg-card">
        <div className="px-5 py-4 border-b">
          <h3 className="text-sm font-semibold">Team Leaderboard</h3>
        </div>
        <div className="flex flex-col items-center justify-center gap-3 text-center py-12">
          <div className="rounded-full bg-muted p-3">
            <Users className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <Text variant="strong" className="block">No review activity yet</Text>
            <Text variant="muted" className="text-sm mt-1">
              Team members will appear here as they start reviewing
            </Text>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b bg-gradient-to-r from-transparent to-muted/20">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Team Leaderboard</h3>
        </div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/50">
        {users.map((user, index) => (
          <LeaderboardRow
            key={user.user_id}
            user={user}
            rank={index + 1}
            isCurrentUser={user.user_id === currentUserId}
          />
        ))}
      </div>
    </div>
  )
}

function LeaderboardRow({
  user,
  rank,
  isCurrentUser,
}: {
  user: EnrichedUserEngagement
  rank: number
  isCurrentUser: boolean
}) {
  const isTop3 = rank <= 3

  if (isTop3) {
    return <TopThreeRow user={user} rank={rank} isCurrentUser={isCurrentUser} />
  }

  return <RegularRow user={user} rank={rank} isCurrentUser={isCurrentUser} />
}

/** Top 3 row with enhanced styling */
function TopThreeRow({
  user,
  rank,
  isCurrentUser,
}: {
  user: EnrichedUserEngagement
  rank: number
  isCurrentUser: boolean
}) {
  const styleKey = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze'
  const styles = RANK_STYLES[styleKey]
  const isFirst = rank === 1
  const showQualityBadge = user.acceptance_rate != null && user.acceptance_rate >= ACCEPTANCE_THRESHOLDS.good

  return (
    <div
      className={cn(
        'relative px-6 py-5 transition-all duration-200 hover:bg-muted/20',
        styles.bg,
        styles.border,
        styles.shadow
      )}
    >
      <Inline gap={4} align="center">
        {/* Rank badge */}
        <div className="flex-shrink-0">
          <RankBadge rank={rank} prominent />
        </div>

        {/* Avatar */}
        <div className="flex-shrink-0">
          <TopAvatar
            name={user.name}
            rank={rank}
            isCurrentUser={isCurrentUser}
          />
        </div>

        {/* Name and optional quality badge */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span
              className={cn(
                'font-semibold truncate',
                isFirst ? 'text-base' : 'text-[15px]',
                isCurrentUser && 'text-blue-700 dark:text-blue-400'
              )}
            >
              {user.name}
            </span>
            {isCurrentUser && (
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 px-1.5 py-0.5 rounded">
                you
              </span>
            )}
          </div>
          {showQualityBadge && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              High quality
            </span>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 flex-shrink-0">
          <StatColumn
            value={user.total_reviews}
            label="reviews"
            large={isFirst}
            colorClass={isFirst ? styles.textColor : undefined}
          />
          <StatColumn
            value={user.acceptance_rate != null ? `${user.acceptance_rate}%` : '—'}
            label="quality"
            large={isFirst}
            colorClass={user.acceptance_rate != null ? getAcceptanceRateColor(user.acceptance_rate) : 'text-muted-foreground'}
          />
        </div>
      </Inline>
    </div>
  )
}

/** Regular row for positions 4+ */
function RegularRow({
  user,
  rank,
  isCurrentUser,
}: {
  user: EnrichedUserEngagement
  rank: number
  isCurrentUser: boolean
}) {
  return (
    <div
      className={cn(
        'px-6 py-3.5 transition-colors',
        isCurrentUser
          ? 'bg-blue-50/70 dark:bg-blue-950/30'
          : 'hover:bg-muted/30'
      )}
    >
      <Inline gap={3} align="center">
        {/* Rank number */}
        <div className="w-8 flex-shrink-0 text-center">
          <span className="text-sm font-medium tabular-nums text-muted-foreground">
            {rank}
          </span>
        </div>

        {/* Avatar */}
        <RegularAvatar name={user.name} isCurrentUser={isCurrentUser} />

        {/* Name */}
        <div className="flex-1 min-w-0">
          <span
            className={cn(
              'text-sm font-medium truncate block',
              isCurrentUser && 'text-blue-700 dark:text-blue-400'
            )}
          >
            {user.name}
            {isCurrentUser && (
              <span className="ml-1.5 text-xs font-normal text-blue-600 dark:text-blue-400">
                (you)
              </span>
            )}
          </span>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="text-right">
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {user.total_reviews}
            </span>
            <Text as="span" variant="help" className="ml-1">
              reviews
            </Text>
          </div>

          <div className="w-14 text-right">
            <span
              className={cn(
                'text-sm font-medium tabular-nums',
                user.acceptance_rate != null
                  ? getAcceptanceRateColor(user.acceptance_rate)
                  : 'text-muted-foreground'
              )}
            >
              {user.acceptance_rate != null ? `${user.acceptance_rate}%` : '—'}
            </span>
          </div>
        </div>
      </Inline>
    </div>
  )
}

/** Stat column for top 3 rows */
function StatColumn({
  value,
  label,
  large,
  colorClass,
}: {
  value: string | number
  label: string
  large?: boolean
  colorClass?: string
}) {
  return (
    <div className="text-right">
      <div
        className={cn(
          'font-bold tabular-nums',
          large ? 'text-2xl' : 'text-xl',
          colorClass
        )}
      >
        {value}
      </div>
      <div className={STAT_LABEL_CLASSES}>{label}</div>
    </div>
  )
}

/** Medal/trophy badges for top 3 */
function RankBadge({ rank, prominent }: { rank: number; prominent?: boolean }) {
  const styleKey = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze'
  const styles = RANK_STYLES[styleKey]
  const Icon = rank === 1 ? Trophy : Medal
  const size = prominent ? (rank === 1 ? 'h-11 w-11' : 'h-10 w-10') : 'h-8 w-8'
  const iconSize = prominent ? (rank === 1 ? 'h-6 w-6' : 'h-5 w-5') : 'h-4 w-4'
  const iconColor = rank === 1 || rank === 3 ? 'text-white' : 'text-slate-700 dark:text-slate-100'

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full',
        `bg-gradient-to-br ${styles.badgeGradient}`,
        styles.badgeShadow,
        size
      )}
    >
      <Icon className={cn(iconColor, iconSize)} />
    </div>
  )
}

/** Larger avatars for top 3 with rings */
function TopAvatar({
  name,
  rank,
  isCurrentUser,
}: {
  name: string
  rank: number
  isCurrentUser: boolean
}) {
  const initials = getInitials(name)
  const bgColor = getColorFromName(name)
  const styleKey = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze'

  const ringColor = isCurrentUser ? 'ring-blue-500 dark:ring-blue-400' : RANK_STYLES[styleKey].ring
  const size = rank === 1 ? 'h-12 w-12 text-base' : 'h-11 w-11 text-sm'

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full font-semibold ring-[3px]',
        ringColor,
        size,
        isCurrentUser
          ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
          : cn(bgColor.bg, bgColor.text)
      )}
    >
      {initials}
    </div>
  )
}

/** Standard avatar for positions 4+ */
function RegularAvatar({
  name,
  isCurrentUser,
}: {
  name: string
  isCurrentUser: boolean
}) {
  const initials = getInitials(name)
  const bgColor = getColorFromName(name)

  return (
    <div
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold flex-shrink-0',
        isCurrentUser
          ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/30'
          : cn(bgColor.bg, bgColor.text)
      )}
    >
      {initials}
    </div>
  )
}

// Utility functions

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '??'
}

function getColorFromName(name: string): { bg: string; text: string } {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }

  const colors = [
    { bg: 'bg-blue-100 dark:bg-blue-900/40', text: 'text-blue-700 dark:text-blue-300' },
    { bg: 'bg-green-100 dark:bg-green-900/40', text: 'text-green-700 dark:text-green-300' },
    { bg: 'bg-purple-100 dark:bg-purple-900/40', text: 'text-purple-700 dark:text-purple-300' },
    { bg: 'bg-orange-100 dark:bg-orange-900/40', text: 'text-orange-700 dark:text-orange-300' },
    { bg: 'bg-pink-100 dark:bg-pink-900/40', text: 'text-pink-700 dark:text-pink-300' },
    { bg: 'bg-cyan-100 dark:bg-cyan-900/40', text: 'text-cyan-700 dark:text-cyan-300' },
  ]

  return colors[Math.abs(hash) % colors.length]
}

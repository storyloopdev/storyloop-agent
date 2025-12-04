import { Text } from '@/components/typography'
import { Inline } from '@/components/layout'
import { Users, Trophy, Medal, TrendingUp } from 'lucide-react'
import { cn } from '@shared/utils'

// =============================================================================
// Types
// =============================================================================

export interface LeaderboardMetric {
  value: number | string
  label: string
  colorClass?: string
}

export interface LeaderboardUser {
  rank: number
  userId: string
  name: string
  username?: string
  primaryMetric: LeaderboardMetric
  secondaryMetric: LeaderboardMetric
  badges?: string[]
}

export interface LeaderboardProps {
  users: LeaderboardUser[]
  currentUserId?: string
  title?: string
}

// =============================================================================
// Visual Constants
// =============================================================================

const RANK_STYLES = {
  gold: {
    bg: 'bg-peachy-cream',
    border: 'border-l-[6px] border-l-brand',
    shadow: 'shadow-[inset_-1px_0_0_0] shadow-brand/10',
    badgeGradient: 'from-peachy-gold to-brand',
    badgeShadow: 'shadow-md shadow-brand/30',
    ring: 'ring-brand',
    textColor: 'text-zinc-700',
  },
  silver: {
    bg: 'bg-[#FAF7F4]',
    border: 'border-l-[5px] border-l-slate-400',
    shadow: 'shadow-[inset_-1px_0_0_0] shadow-slate-400/10',
    badgeGradient: 'from-slate-300 to-slate-400',
    badgeShadow: 'shadow-sm shadow-slate-200/60',
    ring: 'ring-slate-400',
    textColor: 'text-zinc-800',
  },
  bronze: {
    bg: 'bg-[#FAF7F4]',
    border: 'border-l-[5px] border-l-[oklch(0.68_0.15_35)]',  // Warm coral
    shadow: 'shadow-[inset_-1px_0_0_0] shadow-[oklch(0.68_0.15_35)]/10',
    badgeGradient: 'from-[oklch(0.70_0.14_40)] to-[oklch(0.65_0.16_30)]',  // Warm gradient
    badgeShadow: 'shadow-sm shadow-[oklch(0.68_0.15_35)]/30',
    ring: 'ring-[oklch(0.68_0.15_35)]',
    textColor: 'text-zinc-800',
  },
} as const

const STAT_LABEL_CLASSES = 'text-[10px] uppercase tracking-wider text-muted-foreground font-medium'

// =============================================================================
// Main Component
// =============================================================================

export function Leaderboard({
  users,
  currentUserId,
  title = 'Team Leaderboard',
}: LeaderboardProps) {
  if (users.length === 0) {
    return (
      <div className="rounded-xl border bg-card">
        <div className="px-5 py-4 border-b">
          <h3 className="text-sm font-semibold">{title}</h3>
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
          <h3 className="text-sm font-semibold">{title}</h3>
        </div>
      </div>

      {/* Rows */}
      <div className="divide-y divide-border/50">
        {users.map((user) => (
          <LeaderboardRow
            key={user.userId}
            user={user}
            isCurrentUser={user.userId === currentUserId}
          />
        ))}
      </div>
    </div>
  )
}

// =============================================================================
// Row Component
// =============================================================================

function LeaderboardRow({
  user,
  isCurrentUser,
}: {
  user: LeaderboardUser
  isCurrentUser: boolean
}) {
  const isTop3 = user.rank <= 3

  if (isTop3) {
    return <TopThreeRow user={user} isCurrentUser={isCurrentUser} />
  }

  return <RegularRow user={user} isCurrentUser={isCurrentUser} />
}

// =============================================================================
// Top 3 Row
// =============================================================================

function TopThreeRow({
  user,
  isCurrentUser,
}: {
  user: LeaderboardUser
  isCurrentUser: boolean
}) {
  const styleKey = user.rank === 1 ? 'gold' : user.rank === 2 ? 'silver' : 'bronze'
  const styles = RANK_STYLES[styleKey]
  const isFirst = user.rank === 1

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
          <RankBadge rank={user.rank} prominent />
        </div>

        {/* Avatar */}
        <div className="flex-shrink-0">
          <TopAvatar
            name={user.name}
            rank={user.rank}
            isCurrentUser={isCurrentUser}
          />
        </div>

        {/* Name and optional badges */}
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
          {user.badges && user.badges.length > 0 && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {user.badges[0]}
            </span>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 flex-shrink-0">
          <StatColumn
            value={user.secondaryMetric.value}
            label={user.secondaryMetric.label}
            large={isFirst}
            colorClass={isFirst ? styles.textColor : undefined}
          />
          <StatColumn
            value={user.primaryMetric.value}
            label={user.primaryMetric.label}
            large={isFirst}
            colorClass={user.primaryMetric.colorClass}
          />
        </div>
      </Inline>
    </div>
  )
}

// =============================================================================
// Regular Row (4+)
// =============================================================================

function RegularRow({
  user,
  isCurrentUser,
}: {
  user: LeaderboardUser
  isCurrentUser: boolean
}) {
  return (
    <div
      className={cn(
        'px-6 py-3.5 transition-colors',
        isCurrentUser
          ? 'bg-blue-50/70'
          : 'hover:bg-[#FAF7F4]/50'
      )}
    >
      <Inline gap={3} align="center">
        {/* Rank number */}
        <div className="w-8 flex-shrink-0 text-center">
          <span className="text-sm font-medium tabular-nums text-muted-foreground">
            {user.rank}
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
              {user.secondaryMetric.value}
            </span>
            <Text as="span" variant="help" className="ml-1">
              {user.secondaryMetric.label}
            </Text>
          </div>

          <div className="w-14 text-right">
            <span
              className={cn(
                'text-sm font-medium tabular-nums',
                user.primaryMetric.colorClass || 'text-foreground'
              )}
            >
              {user.primaryMetric.value}
            </span>
          </div>
        </div>
      </Inline>
    </div>
  )
}

// =============================================================================
// Sub-Components
// =============================================================================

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

// =============================================================================
// Utilities
// =============================================================================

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

'use client'

import { cn } from '@shared/utils'
import { TrendingUp, TrendingDown, Activity, Users, FileCheck, BarChart3 } from 'lucide-react'
import { Sparkline } from '@/components/charts/sparkline'
import type { AnalyticsSummary, QualityTrendPoint } from '@/lib/api/analytics'
import {
  getAcceptanceStatus,
  getAcceptanceBgColor,
  getAcceptanceRateColorBright,
  getAcceptanceChartColor,
} from '@/lib/utils/acceptance-rate'
import { calculateTrend } from '@/lib/utils/trend'

// Color configurations for StatCard variants
const STAT_CARD_COLORS = {
  blue: {
    bg: 'bg-blue-500/10 dark:bg-blue-500/10',
    icon: 'text-blue-500',
    ring: 'ring-blue-500/20',
  },
  purple: {
    bg: 'bg-purple-500/10 dark:bg-purple-500/10',
    icon: 'text-purple-500',
    ring: 'ring-purple-500/20',
  },
  cyan: {
    bg: 'bg-cyan-500/10 dark:bg-cyan-500/10',
    icon: 'text-cyan-500',
    ring: 'ring-cyan-500/20',
  },
  amber: {
    bg: 'bg-amber-500/10 dark:bg-amber-500/10',
    icon: 'text-amber-500',
    ring: 'ring-amber-500/20',
  },
} as const

interface HeroStatsProps {
  summary: AnalyticsSummary
  trendData?: QualityTrendPoint[]
}

/**
 * HeroStats - Linear/Tinybird-inspired hero metrics section
 *
 * Features the acceptance rate as a bold hero stat with supporting
 * metrics in a visually compelling layout.
 */
export function HeroStats({ summary, trendData }: HeroStatsProps) {
  const hasAcceptanceRate = summary.acceptance_rate != null
  const rate = summary.acceptance_rate ?? 0
  const status = getAcceptanceStatus(rate)

  // Calculate trend from data
  const trend = calculateTrend(trendData ?? [], (d) => d.acceptance_rate)

  // Sparkline data from trend
  const sparklineData = trendData?.map(d => d.acceptance_rate) ?? []

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Hero Acceptance Rate Card */}
      <div className={cn(
        'lg:col-span-2 relative overflow-hidden rounded-xl',
        'bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800',
        'dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-800',
        'border border-zinc-800',
        'p-6 lg:p-8'
      )}>
        {/* Subtle pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
            backgroundSize: '24px 24px',
          }}
        />

        {/* Gradient accent */}
        <div className={cn(
          'absolute top-0 right-0 w-96 h-96 -translate-y-1/2 translate-x-1/3',
          'rounded-full blur-3xl opacity-20',
          hasAcceptanceRate ? getAcceptanceBgColor(rate) : 'bg-zinc-500'
        )} />

        <div className="relative z-10">
          {/* Label */}
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-zinc-400" />
            <span className="text-sm font-medium text-zinc-400 uppercase tracking-wide">
              Acceptance Rate
            </span>
          </div>

          {/* Big number */}
          <div className="flex items-baseline gap-4 mb-4">
            <span className={cn(
              'text-6xl lg:text-7xl font-bold tracking-tight tabular-nums',
              hasAcceptanceRate ? getAcceptanceRateColorBright(rate) : 'text-zinc-500'
            )}>
              {hasAcceptanceRate ? `${rate}` : '—'}
            </span>
            {hasAcceptanceRate && (
              <span className="text-3xl text-zinc-500 font-light">%</span>
            )}

            {/* Trend indicator */}
            {trend.direction !== 'neutral' && trend.value > 0 && (
              <div className={cn(
                'flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium',
                trend.direction === 'up' && 'bg-emerald-500/10 text-emerald-400',
                trend.direction === 'down' && 'bg-red-500/10 text-red-400'
              )}>
                {trend.direction === 'up' ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                <span className="tabular-nums">
                  {trend.direction === 'up' ? '+' : '-'}{trend.value}%
                </span>
              </div>
            )}
          </div>

          {/* Mini sparkline */}
          {sparklineData.length > 1 && (
            <div className="mb-4">
              <Sparkline
                data={sparklineData.slice().reverse()}
                width={200}
                height={40}
                color={getAcceptanceChartColor(rate)}
              />
            </div>
          )}

          {/* Helper text */}
          <p className="text-sm text-zinc-500">
            {hasAcceptanceRate
              ? status === 'good'
                ? 'Excellent quality - keep it up!'
                : status === 'warning'
                  ? 'Good progress - room for improvement'
                  : 'Quality needs attention'
              : 'Start reviewing to track quality'
            }
          </p>
        </div>
      </div>

      {/* Secondary Stats Stack */}
      <div className="flex flex-col gap-4">
        <StatCard
          icon={<FileCheck className="h-5 w-5" />}
          value={summary.total_reviews.toLocaleString()}
          label="Total Reviews"
          color="blue"
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          value={summary.unique_reviewers.toLocaleString()}
          label="Active Reviewers"
          color="purple"
        />
        <StatCard
          icon={<BarChart3 className="h-5 w-5" />}
          value={summary.candidates_reviewed.toLocaleString()}
          label="Items Reviewed"
          color="cyan"
        />
      </div>
    </div>
  )
}

interface StatCardProps {
  icon: React.ReactNode
  value: string
  label: string
  color: keyof typeof STAT_CARD_COLORS
}

/** Secondary stat card with icon and value */
function StatCard({ icon, value, label, color }: StatCardProps) {
  const colors = STAT_CARD_COLORS[color]

  return (
    <div className={cn(
      'flex-1 flex items-center gap-4 p-4 rounded-xl',
      'bg-card border transition-all duration-200',
      'hover:shadow-md hover:border-primary/20',
      'ring-1 ring-transparent hover:ring-primary/10'
    )}>
      <div className={cn(
        'flex h-10 w-10 items-center justify-center rounded-lg',
        colors.bg
      )}>
        <span className={colors.icon}>{icon}</span>
      </div>
      <div>
        <div className="text-2xl font-bold tabular-nums tracking-tight">
          {value}
        </div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </div>
    </div>
  )
}

'use client'

import { cn } from '@shared/utils'
import { TrendingUp, TrendingDown, Activity, Users, FileCheck } from 'lucide-react'
import { Sparkline } from './sparkline'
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
        'bg-brand shadow-md',
        'p-6 lg:p-8'
      )}>
        <div className="relative z-10">
          {/* Label with underline */}
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-zinc-700/20">
            <Activity className="h-4 w-4 text-zinc-700" />
            <span className="text-sm font-medium text-zinc-700 uppercase tracking-wide">
              Acceptance Rate
            </span>
          </div>

          {/* Big number */}
          <div className="flex items-baseline gap-4 mb-4">
            <span className="text-6xl lg:text-7xl font-bold tracking-tight tabular-nums text-zinc-800">
              {hasAcceptanceRate ? `${rate}` : '—'}
            </span>
            {hasAcceptanceRate && (
              <span className="text-3xl text-zinc-700 font-light">%</span>
            )}

            {/* Trend indicator */}
            {trend.direction !== 'neutral' && trend.value > 0 && (
              <div className={cn(
                'flex items-center gap-1 px-2 py-1 rounded-full text-sm font-medium',
                trend.direction === 'up' && 'bg-emerald-500/20 text-emerald-700',
                trend.direction === 'down' && 'bg-red-500/20 text-red-700'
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
                color="#3F3F46"
              />
            </div>
          )}

          {/* Helper text */}
          <p className="text-base text-zinc-700 font-medium">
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
          label="Total Votes"
          color="blue"
        />
        <StatCard
          icon={<Users className="h-5 w-5" />}
          value={summary.unique_reviewers.toLocaleString()}
          label="Active Reviewers"
          color="purple"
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
  return (
    <div className="flex-1 flex items-center gap-4 p-4 rounded-xl bg-brand-muted border border-zinc-100">
      <div className="flex h-10 w-10 items-center justify-center">
        <span className="text-zinc-600">{icon}</span>
      </div>
      <div>
        <div className="text-2xl font-bold tabular-nums tracking-tight text-zinc-900">
          {value}
        </div>
        <div className="text-sm text-zinc-500 uppercase tracking-wide">{label}</div>
      </div>
    </div>
  )
}

'use client'

import { AreaChart } from '@/components/charts'
import { ChartContainer } from '@/components/chart-container'
import { ChartEmptyState } from '@/components/empty-state'
import { TrendingUp } from 'lucide-react'
import type { QualityTrendPoint } from '@/lib/api/analytics'
import {
  getAcceptanceChartColor,
  getAcceptanceStatus,
  ACCEPTANCE_THRESHOLDS,
} from '@/lib/utils/acceptance-rate'
import { getTrendInsight } from '@/lib/utils/trend'

interface QualityTrendChartProps {
  data: QualityTrendPoint[]
}

/**
 * QualityTrendChart - Acceptance rate trend visualization
 *
 * Dark gradient container with Recharts AreaChart.
 * Includes trend insight based on data analysis.
 */
export function QualityTrendChart({ data }: QualityTrendChartProps) {
  if (data.length === 0) {
    return (
      <ChartContainer
        title="Acceptance Rate Trend"
        subtitle="Daily acceptance rate over time"
        accentColor="blue"
      >
        <ChartEmptyState
          icon={<TrendingUp />}
          title="No trend data available"
          description="Start reviewing work items to see acceptance rate trends"
          height={180}
        />
      </ChartContainer>
    )
  }

  // Reverse to show oldest first (left to right)
  const sortedData = [...data].reverse()

  // Calculate current rate and styling
  const currentRate = data[0]?.acceptance_rate ?? 0
  const status = getAcceptanceStatus(currentRate)
  const accentColor = getAccentColorFromStatus(status)
  const chartColor = getAcceptanceChartColor(currentRate)

  // Calculate trend insight using centralized utility
  const insight = getTrendInsight(data, (d) => d.acceptance_rate, 'Quality')

  return (
    <ChartContainer
      title="Acceptance Rate Trend"
      subtitle="Daily acceptance rate over time"
      accentColor={accentColor}
      insight={insight}
    >
      <AreaChart
        data={sortedData}
        xKey="date"
        yKey="acceptance_rate"
        color={chartColor}
        height={180}
        xAxisFormatter={formatDate}
        yAxisFormatter={(value) => `${value}%`}
        tooltipLabelFormatter={formatTooltipDate}
        tooltipValueFormatter={(value) => `${value}% acceptance`}
      />
    </ChartContainer>
  )
}

// Utility functions

function getAccentColorFromStatus(
  status: 'good' | 'warning' | 'poor'
): 'emerald' | 'amber' | 'red' {
  const colorMap = {
    good: 'emerald' as const,
    warning: 'amber' as const,
    poor: 'red' as const,
  }
  return colorMap[status]
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatTooltipDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

'use client'

import { BarChart } from '../../_components/bar-chart'
import { Text } from '@/components/typography'
import { Users } from 'lucide-react'

interface ActiveUsersPoint {
  date: string
  uniqueUsers: number
  totalReviews: number
}

interface ActiveUsersChartProps {
  data: ActiveUsersPoint[]
}

/**
 * ActiveUsersChart - Daily active users visualization
 *
 * Uses Recharts BarChart with theme colors and animations.
 * Loading states are handled by Suspense in the parent.
 */
export function ActiveUsersChart({ data }: ActiveUsersChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-[200px] flex-col items-center justify-center gap-2">
        <div className="rounded-full bg-muted p-2">
          <Users className="h-4 w-4 text-muted-foreground" />
        </div>
        <Text variant="muted">No activity data available</Text>
        <Text variant="help" className="text-center max-w-[200px]">
          User activity will appear here as team members review work items
        </Text>
      </div>
    )
  }

  // Reverse to show oldest first (left to right)
  const sortedData = [...data].reverse()
  const avgUsers =
    sortedData.reduce((sum, d) => sum + d.uniqueUsers, 0) / sortedData.length

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Text variant="help" className="tabular-nums">
          Avg: {avgUsers.toFixed(1)} users/day
        </Text>
      </div>
      <BarChart
        data={sortedData}
        xKey="date"
        yKey="uniqueUsers"
        colors={['hsl(var(--chart-5))']}
        height={180}
        xAxisFormatter={formatDate}
        yAxisFormatter={(value) => `${value}`}
        tooltipLabelFormatter={formatTooltipDate}
        tooltipValueFormatter={(value) => `${value} active users`}
      />
    </div>
  )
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

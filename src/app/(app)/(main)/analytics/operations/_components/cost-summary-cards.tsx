import { Card, CardContent } from '@/components/card'
import { Text } from '@/components/typography'
import type { AIUsageSummary } from '@/lib/api/analytics/types'

interface CostSummaryCardsProps {
  summary: AIUsageSummary | null
  estimatedCost: number
}

export function CostSummaryCards({ summary, estimatedCost }: CostSummaryCardsProps) {
  const totalRequests = summary?.total_requests ?? 0
  const totalTokens = summary?.total_tokens ?? 0
  const avgLatency = summary?.avg_latency_ms ?? 0
  const failedRequests = summary?.failed_requests ?? 0

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <SummaryCard
        value={`$${estimatedCost.toFixed(2)}`}
        label="Estimated Cost"
      />
      <SummaryCard
        value={formatNumber(totalTokens)}
        label="Total Tokens"
      />
      <SummaryCard
        value={totalRequests.toString()}
        label="API Requests"
        highlight={failedRequests > 0 ? 'warning' : undefined}
      />
      <SummaryCard
        value={`${Math.round(avgLatency)}ms`}
        label="Avg Latency"
        highlight={avgLatency > 5000 ? 'warning' : undefined}
      />
    </div>
  )
}

interface SummaryCardProps {
  value: string
  label: string
  highlight?: 'warning' | 'error'
}

function SummaryCard({ value, label, highlight }: SummaryCardProps) {
  return (
    <Card>
      <CardContent className="pt-4 pb-3 text-center">
        <div
          className={`text-2xl font-semibold tabular-nums ${
            highlight === 'warning'
              ? 'text-amber-500'
              : highlight === 'error'
                ? 'text-red-500'
                : 'text-foreground'
          }`}
        >
          {value}
        </div>
        <Text variant="muted" className="text-xs mt-1">
          {label}
        </Text>
      </CardContent>
    </Card>
  )
}

function formatNumber(num: number): string {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`
  }
  return num.toString()
}

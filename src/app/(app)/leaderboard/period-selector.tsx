'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'

export type Period = 'week' | 'month' | 'alltime'

const PERIOD_LABELS: Record<Period, string> = {
  week: 'This Week',
  month: 'This Month',
  alltime: 'All Time',
}

interface PeriodSelectorProps {
  currentPeriod: Period
}

export default function PeriodSelector({ currentPeriod }: PeriodSelectorProps) {
  const router = useRouter()

  return (
    <div className="flex gap-2">
      {Object.entries(PERIOD_LABELS).map(([key, label]) => (
        <Button
          key={key}
          variant={currentPeriod === key ? 'default' : 'outline'}
          size="sm"
          onClick={() => router.push(`/leaderboard?period=${key}`)}
        >
          {label}
        </Button>
      ))}
    </div>
  )
}

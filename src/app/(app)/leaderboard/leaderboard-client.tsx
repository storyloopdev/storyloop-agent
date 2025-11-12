'use client'

import { useState, useTransition } from 'react'
import { TrophyIcon } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { getLeaderboard } from './actions'

interface LeaderboardEntry {
  userId: string
  totalPoints: number
  eventCount: number
}

interface LeaderboardClientProps {
  initialLeaders: LeaderboardEntry[]
}

type Period = 'week' | 'month' | 'alltime'

const PERIOD_LABELS: Record<Period, string> = {
  week: 'This Week',
  month: 'This Month',
  alltime: 'All Time',
}

export default function LeaderboardClient({ initialLeaders }: LeaderboardClientProps) {
  const [period, setPeriod] = useState<Period>('alltime')
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>(initialLeaders)
  const [isPending, startTransition] = useTransition()

  const handlePeriodChange = (newPeriod: Period) => {
    setPeriod(newPeriod)
    startTransition(async () => {
      const result = await getLeaderboard({ period: newPeriod, limit: 100 })
      if (result?.data) {
        setLeaders(result.data.leaders)
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Rankings</CardTitle>
          <div className="flex gap-2">
            {Object.entries(PERIOD_LABELS).map(([key, label]) => (
              <Button
                key={key}
                variant={period === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => handlePeriodChange(key as Period)}
                disabled={isPending}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {leaders.length === 0 ? (
          <EmptyState
            icon={<TrophyIcon />}
            title="No contributors yet"
            description="Be the first to review!"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-neutral-200 text-left text-sm font-medium text-neutral-700">
                  <th className="pb-3 pr-4">Rank</th>
                  <th className="pb-3 pr-4">Contributor</th>
                  <th className="pb-3 pr-4 text-right">Points</th>
                  <th className="pb-3 text-right">Reviews</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {leaders.map((entry, index) => (
                  <tr
                    key={entry.userId}
                    className={`${
                      index < 3 ? 'bg-amber-50/30' : ''
                    } hover:bg-neutral-50`}
                  >
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        {index === 0 && (
                          <span className="text-xl" title="1st Place">
                            🥇
                          </span>
                        )}
                        {index === 1 && (
                          <span className="text-xl" title="2nd Place">
                            🥈
                          </span>
                        )}
                        {index === 2 && (
                          <span className="text-xl" title="3rd Place">
                            🥉
                          </span>
                        )}
                        {index >= 3 && (
                          <span className="text-sm font-medium text-neutral-600">
                            {index + 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-neutral-900">
                          User {entry.userId.substring(0, 8)}
                        </span>
                        <span className="text-xs text-neutral-500">{entry.eventCount} reviews</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-right">
                      <span className="font-semibold text-neutral-900">{entry.totalPoints}</span>
                    </td>
                    <td className="py-3 text-right">
                      <span className="text-neutral-600">{entry.eventCount}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

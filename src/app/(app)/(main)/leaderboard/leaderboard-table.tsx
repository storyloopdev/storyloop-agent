import { TrophyIcon } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'

interface LeaderboardEntry {
  userId: string
  totalPoints: number
  eventCount: number
}

interface LeaderboardTableProps {
  leaders: LeaderboardEntry[]
}

export default function LeaderboardTable({ leaders }: LeaderboardTableProps) {
  if (leaders.length === 0) {
    return (
      <EmptyState
        icon={<TrophyIcon />}
        title="No contributors yet"
        description="Be the first to review!"
      />
    )
  }

  return (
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
  )
}

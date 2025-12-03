import { TrophyIcon } from 'lucide-react'

export function LeaderboardEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100">
        <TrophyIcon className="h-8 w-8 text-neutral-400" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-neutral-900">
        No contributors yet
      </h3>
      <p className="mt-1 text-sm text-neutral-500">
        Be the first to review and claim the top spot!
      </p>
    </div>
  )
}

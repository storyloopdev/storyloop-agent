import { TrophyIcon } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'

export function LeaderboardEmptyState() {
  return (
    <EmptyState
      icon={<TrophyIcon />}
      title="No contributors yet"
      description="Be the first to review and claim the top spot!"
    />
  )
}

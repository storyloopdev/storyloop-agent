import { Stack } from '@/components/layout'

export function LeaderboardSkeleton() {
  return (
    <Stack gap={2}>
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="h-12 animate-pulse rounded bg-neutral-100" />
      ))}
    </Stack>
  )
}

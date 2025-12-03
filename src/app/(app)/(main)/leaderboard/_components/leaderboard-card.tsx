interface LeaderboardCardProps {
  children: React.ReactNode
}

export function LeaderboardCard({ children }: LeaderboardCardProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
      {children}
    </div>
  )
}

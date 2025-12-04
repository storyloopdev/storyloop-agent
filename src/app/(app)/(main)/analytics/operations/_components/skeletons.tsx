import { Skeleton } from '@/components/skeleton'

export function CostSummarySkeleton() {
  return (
    <div className="grid grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="text-center py-3">
          <Skeleton className="h-8 w-20 mx-auto" />
          <Skeleton className="h-4 w-24 mx-auto mt-2" />
        </div>
      ))}
    </div>
  )
}

export function ChartSkeleton() {
  return <Skeleton className="h-[200px] w-full" />
}

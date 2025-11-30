import { Card, CardContent, CardFooter } from '@/components/card'
import { Skeleton } from '@/components/skeleton'

export default function ReviewLoading() {
  return (
    <>
      {/* Main card skeleton */}
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-border/40 bg-card">
          <CardContent className="space-y-8 p-10">
            {/* Field pill */}
            <div className="flex justify-center">
              <Skeleton className="h-7 w-32 rounded-full" />
            </div>

            {/* Hero content box */}
            <div className="rounded-xl border border-border bg-muted/30 p-6 md:p-8">
              <div className="space-y-4">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-5/6" />
                <Skeleton className="h-5 w-4/6" />
              </div>
            </div>
          </CardContent>

          {/* Vote buttons in footer */}
          <CardFooter className="justify-center gap-4">
            <Skeleton className="h-11 w-36 rounded-lg" />
            <Skeleton className="h-11 w-36 rounded-lg" />
          </CardFooter>
        </Card>
      </div>

      {/* Context panel skeleton */}
      <aside className="w-full max-w-sm">
        <Card className="border-border/40 bg-card/90">
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-full" />
            <div className="space-y-3 pt-2">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-24" />
              </div>
              <div className="flex justify-between">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          </CardContent>
        </Card>
      </aside>
    </>
  )
}


import { Card, CardContent, CardFooter } from '@/components/card'
import { Skeleton } from '@/components/skeleton'

export default function ReviewLoading() {
  return (
    <>
      {/* Main card skeleton */}
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-0 bg-card shadow-lg">
          <CardContent className="space-y-8 p-10">
            {/* Field pill */}
            <div className="flex justify-center">
              <Skeleton className="h-7 w-32 rounded-full" />
            </div>

            {/* Title */}
            <Skeleton className="mx-auto h-5 w-3/4" />

            {/* Hero content box */}
            <div className="rounded-2xl bg-muted/50 p-8 shadow-inner md:p-10">
              <div className="space-y-4">
                <Skeleton className="h-6 w-full" />
                <Skeleton className="mx-auto h-6 w-5/6" />
                <Skeleton className="mx-auto h-6 w-4/6" />
              </div>
            </div>
          </CardContent>

          {/* Vote buttons in footer */}
          <CardFooter className="justify-center gap-4">
            <Skeleton className="h-14 w-40 rounded-xl" />
            <Skeleton className="h-14 w-40 rounded-xl" />
          </CardFooter>
        </Card>
      </div>

      {/* Context panel skeleton */}
      <aside className="w-full max-w-sm">
        <Card className="border-0 bg-card/90 shadow-sm">
          <CardContent className="space-y-4 p-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-full" />
            <div className="space-y-2 pt-4">
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          </CardContent>
        </Card>
      </aside>
    </>
  )
}


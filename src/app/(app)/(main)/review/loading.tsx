/**
 * ReviewLoading - Route Loading State
 *
 * Uses SidebarProvider (client component) to match the review page layout.
 * Next.js loading.tsx files can be client components per framework conventions.
 */
import type React from 'react'
import { Card, CardContent, CardFooter } from '@/components/card'
import {
  Sidebar,
  SidebarContent,
  SidebarProvider,
  SidebarInset,
} from '@/components/sidebar'
import { Skeleton } from '@/components/skeleton'

export default function ReviewLoading() {
  return (
    <SidebarProvider defaultOpen={true} style={{ '--sidebar-width': '18rem' } as React.CSSProperties}>
      {/* Main content skeleton */}
      <SidebarInset className="flex flex-1 flex-col items-center py-6 px-4 bg-transparent">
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

        {/* Comments skeleton */}
        <div className="w-full max-w-2xl mt-6 pt-6 border-t border-border/30">
          <Skeleton className="h-4 w-32 mb-4" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </SidebarInset>

      {/* Sidebar skeleton */}
      <Sidebar side="right" className="border-l border-border/40">
        <SidebarContent className="p-5 pt-6">
          <div className="space-y-5">
            {/* Metadata skeleton entries */}
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}


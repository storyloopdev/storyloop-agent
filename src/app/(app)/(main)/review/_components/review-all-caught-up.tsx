'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'

import { EmptyState } from '@/components/empty-state'
import { Card, CardContent } from '@/components/card'
import { cn } from '@shared/utils'
import { ApplicationHealth } from './health-check'

interface ReviewAllCaughtUpProps {
  workspaceId: string
  workspaceName?: string
}

/**
 * Shown when there are genuinely no candidates to review.
 * Displays a calm empty state with progressive reveal for health checks.
 *
 * Design: No buttons on initial load. Subtle "Check application status" trigger
 * below divider. Clicking expands to show ApplicationHealth (which includes
 * nested "Check service status" trigger for ServiceHealth).
 */
export function ReviewAllCaughtUp({ workspaceId, workspaceName }: ReviewAllCaughtUpProps) {
  const [showHealth, setShowHealth] = useState(false)

  const handleShowHealth = () => {
    setShowHealth(true)
  }

  return (
    <div className="w-full max-w-2xl py-8">
      {/* Calm baseline - no buttons */}
      <EmptyState
        icon={<CheckCircle2 />}
        title="All caught up!"
        description="No work items pending review. Check back later or sync your Azure DevOps project."
      />

      {/* Divider */}
      <div className="mt-8 border-t" />

      {/* Progressive reveal section */}
      <div className="mt-4">
        {!showHealth ? (
          // Trigger - subtle text, bottom-right aligned
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleShowHealth}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Check application status"
              aria-expanded={showHealth}
            >
              Check application status
            </button>
          </div>
        ) : (
          // Expanded health panel with smooth transition
          <div
            className={cn(
              'overflow-hidden transition-all duration-300 ease-in-out',
              showHealth ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'
            )}
          >
            <Card className="border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
              <CardContent className="pt-6">
                <ApplicationHealth workspaceId={workspaceId} workspaceName={workspaceName} />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

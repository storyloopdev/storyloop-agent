'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'

import { EmptyState } from '@/components/empty-state'
import { HealthCheck } from './health-check'
import { cn } from '@shared/utils'

/**
 * Shown when there are genuinely no candidates to review.
 * Displays an engaging empty state with optional health check for assurance.
 */
export function ReviewAllCaughtUp() {
  const router = useRouter()
  const [showDiagnostics, setShowDiagnostics] = useState(false)

  const handleRefresh = () => {
    router.refresh()
  }

  return (
    <div className="w-full max-w-2xl py-8">
      <EmptyState
        icon={<CheckCircle2 />}
        title="All caught up!"
        description="No work items pending review. Check back later or sync your Azure DevOps project."
        primaryAction={{
          label: 'Check Again',
          onClick: handleRefresh,
          icon: <RefreshCw className="h-4 w-4" />,
        }}
        secondaryAction={{
          label: showDiagnostics ? 'Hide Diagnostics' : 'Run Diagnostics',
          onClick: () => setShowDiagnostics(!showDiagnostics),
          icon: showDiagnostics ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />,
        }}
      />

      {/* Collapsible health check section */}
      <div
        className={cn(
          'mt-6 overflow-hidden transition-all duration-300 ease-in-out',
          showDiagnostics ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'
        )}
      >
        <div className="border-t pt-6">
          <HealthCheck onRetry={handleRefresh} />
        </div>
      </div>
    </div>
  )
}

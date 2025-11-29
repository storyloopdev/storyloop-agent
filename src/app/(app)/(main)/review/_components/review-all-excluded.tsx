'use client'

import { useRouter } from 'next/navigation'
import { FilterX, Settings, RefreshCw } from 'lucide-react'

import { EmptyState } from '@/components/empty-state'

/**
 * Shown when all candidates have been filtered by exclusion rules.
 * Provides guidance to adjust exclusions in settings.
 */
export function ReviewAllExcluded() {
  const router = useRouter()

  const handleRefresh = () => {
    router.refresh()
  }

  return (
    <div className="w-full max-w-2xl py-8">
      <EmptyState
        icon={<FilterX />}
        title="All candidates excluded"
        description={
          <>
            Your exclusion rules are filtering out all remaining candidates.
            Adjust your exclusions in settings to see more items for review.
          </>
        }
        primaryAction={{
          label: 'Adjust Exclusions',
          href: '/settings/ado',
          icon: <Settings className="h-4 w-4" />,
        }}
        secondaryAction={{
          label: 'Check Again',
          onClick: handleRefresh,
          icon: <RefreshCw className="h-4 w-4" />,
        }}
      />
    </div>
  )
}

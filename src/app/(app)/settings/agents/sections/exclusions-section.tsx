'use client'

import { useAction } from 'next-safe-action/hooks'
import { ExclusionsConfig } from '@/app/(app)/settings/_components/exclusions-config'
import { updateFilterExclusionsAction } from '../actions'
import type { ExclusionConfig } from '@shared/exclusions'
import type { ReviewFieldConfig } from '@shared/review-fields'

interface ExclusionsSectionProps {
  workspaceId: string
  reviewFields: ReviewFieldConfig[]
  exclusionRules: ExclusionConfig[]
}

/**
 * ExclusionsSection - Exclusions configuration within the Agent Dashboard.
 *
 * This component wraps the ExclusionsConfig component and connects it to
 * the filter worker settings via server action.
 *
 * Exclusions are evaluated at sync-time to prevent candidates from being
 * created for work items matching the configured rules.
 */
export function ExclusionsSection({
  workspaceId,
  reviewFields,
  exclusionRules,
}: ExclusionsSectionProps) {
  const { execute, isExecuting, result } = useAction(updateFilterExclusionsAction)

  const handleExclusionsChange = (newExclusions: ExclusionConfig[]) => {
    execute({ exclusions: newExclusions })
  }

  const error = result.serverError ?? result.validationErrors?._errors?.[0] ?? null

  return (
    <ExclusionsConfig
      reviewFields={reviewFields}
      exclusions={exclusionRules}
      onExclusionsChange={handleExclusionsChange}
      isAdoConnected={true}
      disabled={isExecuting}
      isSaving={isExecuting}
      error={error}
    />
  )
}

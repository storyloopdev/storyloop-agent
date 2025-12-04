'use client'

import { useAction } from 'next-safe-action/hooks'
import { ExclusionsConfig } from '@/app/(app)/settings/_components/exclusions-config'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { updateFilterExclusionsAction } from '@/app/(app)/settings/agents/actions'
import type { ExclusionConfig } from '@shared/exclusions'
import type { ReviewFieldConfig } from '@shared/review-fields'

interface ExclusionsSettingsProps {
  workspaceId: string
  reviewFields: ReviewFieldConfig[]
  exclusionRules: ExclusionConfig[]
}

export function ExclusionsSettings({
  reviewFields,
  exclusionRules,
}: ExclusionsSettingsProps) {
  const { execute, isExecuting, result } = useAction(updateFilterExclusionsAction)

  const handleExclusionsChange = (newExclusions: ExclusionConfig[]) => {
    execute({ exclusions: newExclusions })
  }

  const error = result.serverError ?? result.validationErrors?._errors?.[0] ?? null

  return (
    <SettingsCard>
      <SettingsRow
        label="Exclusion rules"
        description="Work items matching these rules will be skipped during sync"
        fullWidth
      >
        <div className="max-w-md w-full">
          <ExclusionsConfig
            reviewFields={reviewFields}
            exclusions={exclusionRules}
            onExclusionsChange={handleExclusionsChange}
            isAdoConnected={true}
            disabled={isExecuting}
            isSaving={isExecuting}
            error={error}
          />
        </div>
      </SettingsRow>
    </SettingsCard>
  )
}

'use client'

import type { SetupStep, SetupStepProps } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface WizardStepWrapperProps {
  step: SetupStep
  workspaceId?: string
  initialConfig?: AdoConfiguration | null
  onComplete: () => void
  onSkip?: () => void
}

export function WizardStepWrapper({ step, workspaceId, initialConfig, onComplete, onSkip }: WizardStepWrapperProps) {
  const StepComponent = step.component
  const actualWorkspaceId = workspaceId || ''

  const stepProps: SetupStepProps = {
    workspaceId: actualWorkspaceId,
    initialConfig,
    onComplete,
    onSkip: step.skippable ? onSkip : undefined,
    canSkip: step.skippable ?? false,
    isRequired: step.required,
  }

  return (
    <div className="w-full">
      <StepComponent {...stepProps} />
    </div>
  )
}


'use client'

import { useRouter } from 'next/navigation'
import { Wizard } from './_components/wizard'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface OnboardingProps {
  initialStepId?: string
  workspaceId: string
  initialConfig?: AdoConfiguration | null
}

export function Onboarding({ initialStepId, workspaceId, initialConfig }: OnboardingProps) {
  const actualWorkspaceId = workspaceId
  const router = useRouter()

  const handleComplete = () => {
    // All onboarding steps complete - redirect to review
    // Use window.location for hard redirect to ensure page loads
    window.location.href = '/review'
  }

  return (
    <Wizard
      workspaceId={actualWorkspaceId}
      initialStepId={initialStepId}
      initialConfig={initialConfig}
      onComplete={handleComplete}
    />
  )
}

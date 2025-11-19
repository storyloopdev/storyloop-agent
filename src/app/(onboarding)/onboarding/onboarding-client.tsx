'use client'

import { useRouter } from 'next/navigation'
import { Wizard } from '@/components/onboarding/wizard'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface OnboardingClientProps {
  initialStepId?: string
  workspaceId: string
  initialConfig?: AdoConfiguration | null
}

export function OnboardingClient({ initialStepId, workspaceId, initialConfig }: OnboardingClientProps) {
  const actualWorkspaceId = workspaceId
  console.log('[OnboardingClient] ===== RENDER =====', {
    initialStepId,
    workspaceId,
    hasConfig: !!initialConfig,
    timestamp: new Date().toISOString(),
  })

  const router = useRouter()

  const handleComplete = () => {
    console.log('[OnboardingClient] handleComplete CALLED - redirecting to /review')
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

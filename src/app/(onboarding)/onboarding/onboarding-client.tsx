'use client'

import { useRouter } from 'next/navigation'
import { Wizard } from '@/components/onboarding/wizard'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface OnboardingClientProps {
  initialStepId?: string
  organizationId: string
  initialConfig?: AdoConfiguration | null
}

export function OnboardingClient({ initialStepId, organizationId, initialConfig }: OnboardingClientProps) {
  console.log('[OnboardingClient] ===== RENDER =====', {
    initialStepId,
    organizationId,
    hasConfig: !!initialConfig,
    timestamp: new Date().toISOString(),
  })

  const router = useRouter()

  const handleComplete = () => {
    console.log('[OnboardingClient] handleComplete CALLED - redirecting to /review')
    // All onboarding steps complete - redirect to review
    router.push('/review')
    router.refresh()
  }

  return (
    <Wizard
      organizationId={organizationId}
      initialStepId={initialStepId}
      initialConfig={initialConfig}
      onComplete={handleComplete}
    />
  )
}

'use client'

import { Wizard } from '@/components/onboarding/wizard'
import { useRouter } from 'next/navigation'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface OnboardingClientProps {
  organizationId: string
  initialConfig: AdoConfiguration | null
}

export function OnboardingClient({ organizationId, initialConfig }: OnboardingClientProps) {
  const router = useRouter()

  const handleComplete = () => {
    // Refresh to update guards and redirect
    router.refresh()
    router.push('/review')
  }

  return (
    <div className="mx-auto max-w-7xl">
      <Wizard organizationId={organizationId} initialConfig={initialConfig} onComplete={handleComplete} />
    </div>
  )
}


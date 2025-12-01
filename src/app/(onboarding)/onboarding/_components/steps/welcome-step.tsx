'use client'

import { Building2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/button'
import type { SetupStepProps } from '@/lib/onboarding/types'

export function WelcomeStep({ onComplete }: SetupStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
          <Building2 className="h-6 w-6 text-blue-600" />
        </div>
      </div>

      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold text-neutral-900">
          Welcome to Storyloop
        </h3>
        <p className="text-sm text-neutral-600">
          Let us get your workspace set up. We will guide you through connecting Azure DevOps
          and configuring your review settings. This will only take a few minutes.
        </p>
      </div>

      <div className="pt-2">
        <Button onClick={onComplete} size="lg" className="w-full gap-2">
          Get started
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}


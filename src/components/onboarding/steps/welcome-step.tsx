'use client'

import { Building2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/button'
import type { SetupStepProps } from '@/lib/onboarding/types'

export function WelcomeStep({ onComplete }: SetupStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center mb-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
          <Building2 className="h-8 w-8 text-blue-600" />
        </div>
      </div>

      <div className="text-center space-y-4">
        <h3 className="text-xl font-semibold text-neutral-900">
          Welcome to adno
        </h3>
        <p className="text-neutral-600 max-w-2xl mx-auto">
          Let's get your workspace set up. We'll guide you through connecting Azure DevOps
          and configuring your review settings. This will only take a few minutes.
        </p>
      </div>

      <div className="mt-8 flex justify-center">
        <Button onClick={onComplete} size="lg" className="gap-2">
          Get started
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}


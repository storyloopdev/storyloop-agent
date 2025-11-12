'use client'

import { CheckCircle2, ArrowRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import type { SetupStepProps } from '@/lib/onboarding/types'

export function CompleteStep({ onComplete }: SetupStepProps) {
  const router = useRouter()

  const handleFinish = () => {
    router.push('/review')
    onComplete()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center mb-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-8 w-8 text-green-600" />
        </div>
      </div>

      <div className="text-center space-y-4">
        <h3 className="text-xl font-semibold text-neutral-900">
          Setup complete!
        </h3>
        <p className="text-neutral-600 max-w-2xl mx-auto">
          Your workspace is configured and ready to use. You can start reviewing work items for clarity.
        </p>
      </div>

      <div className="mt-8 flex justify-center">
        <Button onClick={handleFinish} size="lg" className="gap-2">
          Go to Review
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}


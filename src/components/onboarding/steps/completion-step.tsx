'use client'

import { useEffect, useCallback, useRef } from 'react'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/button'
import type { SetupStepProps } from '@/lib/onboarding/types'

export function CompletionStep({ onComplete }: SetupStepProps) {
  // CRITICAL FIX: Track if component is still mounted to prevent timer from firing after unmount
  const isMountedRef = useRef(true)

  // Stabilize callback to prevent timer reset
  const handleComplete = useCallback(() => {
    console.log('[CompletionStep] handleComplete called', {
      isMounted: isMountedRef.current,
      timestamp: new Date().toISOString(),
    })

    // Only call onComplete if component is still mounted
    if (isMountedRef.current) {
      console.log('[CompletionStep] Calling onComplete()')
      onComplete()
    } else {
      console.warn('[CompletionStep] Component unmounted, skipping onComplete()')
    }
  }, [onComplete])

  // Auto-redirect after 5 seconds (increased from 3 to prevent race conditions)
  useEffect(() => {
    // Reset mounted flag on mount
    isMountedRef.current = true

    const timer = setTimeout(handleComplete, 5000) // Increased to 5 seconds

    return () => {
      isMountedRef.current = false // Mark as unmounted
      clearTimeout(timer)
    }
  }, [handleComplete])

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      {/* Content section - more spacious and celebratory */}
      <div className="px-8 py-12">
        <div className="flex flex-col items-center justify-center space-y-8">
          {/* Success icon - larger and more prominent */}
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-green-50 to-emerald-50 border-4 border-green-100">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </div>

          {/* Success message - more engaging */}
          <div className="text-center space-y-3 max-w-md">
            <h1 className="text-3xl font-bold text-neutral-900">You&apos;re all set!</h1>
            <p className="text-base text-neutral-600 leading-relaxed">
              Your workspace is ready to go. Start reviewing work items and help your team deliver better software.
            </p>
          </div>

          {/* Action button - more prominent */}
          <div className="pt-2 w-full max-w-sm">
            <Button onClick={handleComplete} size="lg" className="w-full shadow-md hover:shadow-lg transition-shadow">
              Start Reviewing
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <p className="mt-4 text-center text-xs text-neutral-500">
              Taking you there automatically in a moment...
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}


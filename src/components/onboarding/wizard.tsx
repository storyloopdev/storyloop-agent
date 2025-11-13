'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { setupStepRegistry } from '@/lib/onboarding/registry'
import { WizardProgress } from './wizard-progress'
import { WizardStepWrapper } from './wizard-step'
import { Button } from '@/components/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { SetupStep } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface WizardProps {
  organizationId: string
  initialStepId?: string
  initialConfig?: AdoConfiguration | null
  onComplete: () => void
}

export function Wizard({ organizationId, initialStepId, initialConfig, onComplete }: WizardProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [currentStepId, setCurrentStepId] = useState<string | null>(null)
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([])
  const [steps, setSteps] = useState<SetupStep[]>([])

  // Initialize steps and current step
  useEffect(() => {
    const orderedSteps = setupStepRegistry.getOrderedSteps()
    setSteps(orderedSteps)

    // Validate completed steps
    const validateSteps = async () => {
      const completed: string[] = []
      for (const step of orderedSteps) {
        const isValid = await step.validate(organizationId)
        if (isValid) {
          completed.push(step.id)
        }
      }
      setCompletedStepIds(completed)

      // Determine initial step
      if (initialStepId && orderedSteps.some((s) => s.id === initialStepId)) {
        setCurrentStepId(initialStepId)
      } else {
        const nextStepId = setupStepRegistry.getNextStepId(completed)
        setCurrentStepId(nextStepId || orderedSteps[0]?.id || null)
      }
    }

    validateSteps()
  }, [organizationId, initialStepId])

  const currentStep = currentStepId ? setupStepRegistry.get(currentStepId) : null
  const currentIndex = currentStepId ? steps.findIndex((s) => s.id === currentStepId) : -1
  const canGoBack = currentIndex > 0
  const canGoNext = currentIndex < steps.length - 1

  const handleStepComplete = async () => {
    if (!currentStepId) return

    // Validate step is actually complete
    const step = setupStepRegistry.get(currentStepId)
    if (step) {
      const isValid = await step.validate(organizationId)
      if (isValid) {
        setCompletedStepIds((prev) => {
          if (!prev.includes(currentStepId)) {
            return [...prev, currentStepId]
          }
          return prev
        })

        // Move to next step
        const nextStepId = setupStepRegistry.getNextStepId([...completedStepIds, currentStepId])
        if (nextStepId) {
          setCurrentStepId(nextStepId)
        } else {
          // All steps complete
          onComplete()
        }
      }
    }
  }

  const handleSkip = () => {
    if (!currentStepId) return

    // Move to next step without marking as complete
    const nextStepId = setupStepRegistry.getNextStepId(completedStepIds)
    if (nextStepId && nextStepId !== currentStepId) {
      setCurrentStepId(nextStepId)
    } else {
      // Check if all required steps are done
      const requiredSteps = setupStepRegistry.getRequiredSteps()
      const completedRequired = requiredSteps.filter((s) => completedStepIds.includes(s.id))
      if (completedRequired.length === requiredSteps.length) {
        onComplete()
      } else {
        // Find next required step
        const nextRequired = requiredSteps.find((s) => !completedStepIds.includes(s.id))
        if (nextRequired) {
          setCurrentStepId(nextRequired.id)
        }
      }
    }
  }

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentStepId(steps[currentIndex - 1].id)
    }
  }

  const handleNext = async () => {
    if (!currentStepId) return

    // Validate current step before moving forward
    const step = setupStepRegistry.get(currentStepId)
    if (step) {
      const isValid = await step.validate(organizationId)
      if (isValid) {
        handleStepComplete()
      } else {
        // Step not complete, but allow moving forward for optional steps
        if (!step.required) {
          handleSkip()
        }
      }
    }
  }

  if (!currentStep) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-neutral-600">Loading setup wizard...</p>
        </div>
      </div>
    )
  }

  const isRequired = currentStep.required
  const canSkip = currentStep.skippable ?? false

  return (
    <div className="w-full max-w-4xl mx-auto">
      <WizardProgress
        steps={steps}
        currentStepId={currentStepId!}
        completedStepIds={completedStepIds}
      />

      <div className="bg-white rounded-lg border border-neutral-200 shadow-sm p-8">
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-neutral-900 mb-2">{currentStep.title}</h2>
          {currentStep.description && (
            <p className="text-neutral-600">{currentStep.description}</p>
          )}
        </div>

        <WizardStepWrapper
          step={currentStep}
          organizationId={organizationId}
          initialConfig={initialConfig}
          onComplete={handleStepComplete}
          onSkip={canSkip ? handleSkip : undefined}
        />

        <div className="mt-8 flex items-center justify-between border-t border-neutral-200 pt-6">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={!canGoBack || isPending}
            className="gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <div className="flex items-center gap-3">
            {canSkip && !isRequired && (
              <Button
                variant="ghost"
                onClick={handleSkip}
                disabled={isPending}
              >
                Skip
              </Button>
            )}
            <Button
              onClick={handleNext}
              disabled={isPending}
              className="gap-2"
            >
              {currentStep.id === 'complete' ? 'Finish' : 'Next'}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}


'use client'

import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { setupStepRegistry } from '@/lib/onboarding/registry'
import { registerDefaultStepsClient } from '@/lib/onboarding/steps.client'
import { SimpleProgressIndicator } from './simple-progress-indicator'
import { WizardStepWrapper } from './wizard-step'
import { updateOnboardingStep } from '@/app/(app)/workspaces/actions'
import type { SetupStep } from '@/lib/onboarding/types'
import type { AdoConfiguration } from '@/lib/db/queries/settings'

interface WizardProps {
  workspaceId: string
  initialStepId?: string
  initialConfig?: AdoConfiguration | null
  onComplete: () => void
}

export function Wizard({ workspaceId, initialStepId, initialConfig, onComplete }: WizardProps) {
  const [currentStepId, setCurrentStepId] = useState<string | null>(initialStepId || null)
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([])
  const [steps, setSteps] = useState<SetupStep[]>([])
  const hasInitializedRef = useRef(false)

  // Initialize steps and current step (only once)
  useEffect(() => {
    // Prevent re-initialization when parent re-renders with new props
    if (hasInitializedRef.current) {
      return
    }
    try {
      // Register steps on client side (must happen before accessing registry)
      registerDefaultStepsClient()

      const orderedSteps = setupStepRegistry.getOrderedSteps()
      setSteps(orderedSteps)

      // If no steps registered, throw error
      if (orderedSteps.length === 0) {
        throw new Error('Failed to register wizard steps. Check console for import errors.')
      }

      // Start with first step (validation happens during wizard flow, not on mount)
      let startingStep: string | null
      let initialCompleted: string[] = []

      if (initialStepId && orderedSteps.some((s) => s.id === initialStepId)) {
        startingStep = initialStepId

        // Mark all steps BEFORE the initial step as completed
        const startIndex = orderedSteps.findIndex((s) => s.id === initialStepId)
        if (startIndex > 0) {
          initialCompleted = orderedSteps.slice(0, startIndex).map((s) => s.id)
        }
      } else {
        startingStep = orderedSteps[0]?.id || null
      }

      setCurrentStepId(startingStep)
      setCompletedStepIds(initialCompleted)

      // Mark as initialized to prevent re-runs
      hasInitializedRef.current = true
    } catch (error) {
      // Let error boundary handle this or show error state
      throw error
    }
  }, []) // Empty dependencies - run only once on mount

  const currentStep = currentStepId ? setupStepRegistry.get(currentStepId) : null
  const currentIndex = currentStepId ? steps.findIndex((s) => s.id === currentStepId) : -1

  const handleStepComplete = async () => {
    if (!currentStepId) {
      return
    }

    // Mark current step as complete and move to next
    const newCompleted = completedStepIds.includes(currentStepId)
      ? completedStepIds
      : [...completedStepIds, currentStepId]

    setCompletedStepIds(newCompleted)

    // Move to next step
    const nextStepId = setupStepRegistry.getNextStepId(newCompleted)

    if (nextStepId) {
      // Await step persistence BEFORE updating UI state
      try {
        await updateOnboardingStep({ workspaceId, stepId: nextStepId })
        // Only update UI after successful persistence
        setCurrentStepId(nextStepId)
      } catch (error) {
        // Don't update UI to prevent state mismatch
        toast.error('Failed to save progress. Please try again.')
        console.error('[Wizard] Failed to update onboarding step:', error)
      }
    } else {
      // All steps complete - show completion UI
      console.log('[Wizard] All steps complete:', {
        completedSteps: newCompleted,
        nextStepId: null,
        timestamp: new Date().toISOString()
      })

      // Try to clear DB state, but show completion UI regardless
      // (User has genuinely completed all steps, DB is just for resume-ability)
      try {
        await updateOnboardingStep({ workspaceId, stepId: null })
      } catch (error) {
        // Non-critical: user can still proceed to completion
        console.warn('[Wizard] Failed to clear step (non-critical):', error)
      }

      // Always show completion UI when all steps are done
      setCurrentStepId(null)
    }
  }

  const handleSkip = async () => {
    if (!currentStepId) return

    // Move to next step without marking current step as complete
    const nextStepId = setupStepRegistry.getNextStepId(completedStepIds)

    if (nextStepId && nextStepId !== currentStepId) {
      // Await step persistence BEFORE updating UI state
      try {
        await updateOnboardingStep({ workspaceId, stepId: nextStepId })
        setCurrentStepId(nextStepId)
      } catch (error) {
        // Don't update UI to prevent state mismatch
        toast.error('Failed to save progress. Please try again.')
        console.error('[Wizard] Failed to update onboarding step (skip):', error)
      }
    } else {
      // No next step - all required steps complete, finish onboarding
      // Clear onboarding step in database (must await before redirect!)
      try {
        await updateOnboardingStep({ workspaceId, stepId: null })
      } catch (error) {
        // Error clearing step, but continue with completion
      }

      onComplete()
    }
  }

  // If currentStepId is null, all steps are complete - show completion UI
  if (currentStepId === null) {
    const { CompletionStep } = require('./steps/completion-step')
    return (
      <div className="w-full max-w-lg mx-auto">
        {/* Simple progress indicator showing 100% */}
        <SimpleProgressIndicator
          currentStep={steps.length}
          totalSteps={steps.length}
          stepLabels={steps.map((s) => s.title)}
        />
        <CompletionStep onComplete={onComplete} />
      </div>
    )
  }

  // If currentStep doesn't exist (shouldn't happen), show loading
  if (!currentStep) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-neutral-600">Loading setup wizard...</p>
        </div>
      </div>
    )
  }

  const canSkip = currentStep.skippable ?? false

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Simple progress indicator for all steps */}
      <SimpleProgressIndicator
        currentStep={currentIndex + 1}
        totalSteps={steps.length}
        stepLabels={steps.map((s) => s.title)}
      />

      {/* All steps render their own card */}
      <div>
        <WizardStepWrapper
          step={currentStep}
          workspaceId={workspaceId}
          initialConfig={initialConfig}
          onComplete={handleStepComplete}
          onSkip={canSkip ? handleSkip : undefined}
        />
      </div>
    </div>
  )
}


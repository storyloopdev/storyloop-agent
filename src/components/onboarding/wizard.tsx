'use client'

import { useState, useEffect, useRef } from 'react'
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
  console.log('[Wizard] ===== COMPONENT RENDER =====', {
    initialStepId,
    workspaceId,
    timestamp: new Date().toISOString(),
  })

  const [currentStepId, setCurrentStepId] = useState<string | null>(null)
  const [completedStepIds, setCompletedStepIds] = useState<string[]>([])
  const [steps, setSteps] = useState<SetupStep[]>([])
  const hasInitializedRef = useRef(false)

  console.log('[Wizard] Current State:', {
    currentStepId,
    completedStepIds,
    hasInitialized: hasInitializedRef.current,
    stepsCount: steps.length,
  })

  // Initialize steps and current step (only once)
  useEffect(() => {
    console.log('[Wizard] useEffect TRIGGERED', {
      hasInitialized: hasInitializedRef.current,
      initialStepId,
    })

    // Prevent re-initialization when parent re-renders with new props
    if (hasInitializedRef.current) {
      console.warn('[Wizard] useEffect BLOCKED - already initialized')
      return
    }
    try {
      // Register steps on client side (must happen before accessing registry)
      console.log('[Wizard] Registering steps...')
      registerDefaultStepsClient()

      const orderedSteps = setupStepRegistry.getOrderedSteps()
      console.log('[Wizard] Got ordered steps:', orderedSteps.map(s => s.id))
      setSteps(orderedSteps)

      // If no steps registered, throw error
      if (orderedSteps.length === 0) {
        console.error('[Wizard] ERROR: No steps registered!')
        throw new Error('Failed to register wizard steps. Check console for import errors.')
      }

      // Start with first step (validation happens during wizard flow, not on mount)
      let startingStep: string | null
      let initialCompleted: string[] = []

      if (initialStepId && orderedSteps.some((s) => s.id === initialStepId)) {
        startingStep = initialStepId
        console.log('[Wizard] Starting with initialStepId:', initialStepId)

        // Mark all steps BEFORE the initial step as completed
        const startIndex = orderedSteps.findIndex((s) => s.id === initialStepId)
        if (startIndex > 0) {
          initialCompleted = orderedSteps.slice(0, startIndex).map((s) => s.id)
          console.log('[Wizard] Marking previous steps as completed:', initialCompleted)
        }
      } else {
        startingStep = orderedSteps[0]?.id || null
        console.log('[Wizard] Starting with first step:', startingStep)
      }

      setCurrentStepId(startingStep)
      setCompletedStepIds(initialCompleted)

      // Mark as initialized to prevent re-runs
      hasInitializedRef.current = true
      console.log('[Wizard] Initialization COMPLETE')
    } catch (error) {
      console.error('[Wizard] Initialization ERROR:', error)
      // Let error boundary handle this or show error state
      throw error
    }
  }, []) // Empty dependencies - run only once on mount

  const currentStep = currentStepId ? setupStepRegistry.get(currentStepId) : null
  const currentIndex = currentStepId ? steps.findIndex((s) => s.id === currentStepId) : -1

  const handleStepComplete = async () => {
    console.log('[Wizard] handleStepComplete CALLED', {
      currentStepId,
      completedStepIds,
    })

    if (!currentStepId) {
      console.warn('[Wizard] handleStepComplete: No currentStepId, returning')
      return
    }

    // CRITICAL FIX: Special handling for completion step
    // When completion step calls onComplete, we're done with onboarding
    if (currentStepId === 'completion') {
      console.log('[Wizard] Completion step finished - clearing DB and redirecting')

      // Clear onboarding step in database before redirect
      try {
        await updateOnboardingStep({ workspaceId, stepId: null })
        console.log('[Wizard] Onboarding step cleared from DB')
      } catch (error) {
        console.error('[Wizard] Failed to clear onboarding step:', error)
      }

      // Call the parent onComplete to redirect to /review
      onComplete()
      return
    }

    // All other steps: mark as complete and move to next
    const newCompleted = completedStepIds.includes(currentStepId)
      ? completedStepIds
      : [...completedStepIds, currentStepId]

    console.log('[Wizard] Updating completedStepIds:', newCompleted)
    setCompletedStepIds(newCompleted)

    // Move to next step
    const nextStepId = setupStepRegistry.getNextStepId(newCompleted)
    console.log('[Wizard] Next step calculated:', nextStepId)

    if (nextStepId) {
      console.log('[Wizard] Persisting step to database:', nextStepId)

      // Await step persistence BEFORE updating UI state
      try {
        await updateOnboardingStep({ workspaceId, stepId: nextStepId })
        console.log('[Wizard] Step persisted successfully, updating UI to:', nextStepId)
        // Only update UI after successful persistence
        setCurrentStepId(nextStepId)
      } catch (error) {
        console.error('[Wizard] Failed to persist onboarding step:', error)
        // Don't update UI to prevent state mismatch
        // TODO: Show error toast to user
      }
    } else {
      // This shouldn't happen with our new navigation logic
      // But if it does, complete onboarding
      console.warn('[Wizard] Unexpected: No next step found after non-completion step')

      try {
        await updateOnboardingStep({ workspaceId, stepId: null })
      } catch (error) {
        console.error('[Wizard] Failed to clear onboarding step:', error)
      }

      onComplete()
    }
  }

  const handleSkip = async () => {
    if (!currentStepId) return

    console.log('[Wizard] handleSkip CALLED', {
      currentStepId,
      completedStepIds,
    })

    // Move to next step without marking current step as complete
    const nextStepId = setupStepRegistry.getNextStepId(completedStepIds)
    console.log('[Wizard] Next step after skip:', nextStepId)

    if (nextStepId && nextStepId !== currentStepId) {
      console.log('[Wizard] Persisting skip to database:', nextStepId)

      // CRITICAL FIX: Await step persistence BEFORE updating UI state
      try {
        await updateOnboardingStep({ workspaceId, stepId: nextStepId })
        console.log('[Wizard] Skip persisted successfully, updating UI to:', nextStepId)
        setCurrentStepId(nextStepId)
      } catch (error) {
        console.error('[Wizard] Failed to persist onboarding step:', error)
        // Don't update UI to prevent state mismatch
      }
    } else {
      // No next step - all required steps complete, finish onboarding
      console.log('[Wizard] No next step after skip - onboarding complete, calling onComplete()')

      // Clear onboarding step in database (must await before redirect!)
      try {
        await updateOnboardingStep({ workspaceId, stepId: null })
      } catch (error) {
        console.error('[Wizard] Failed to clear onboarding step:', error)
      }

      onComplete()
    }
  }

  // If currentStepId is null, all steps are complete - show completion UI
  if (currentStepId === null) {
    const { CompletionStep } = require('@/components/onboarding/steps/completion-step')
    return (
      <div className="w-full max-w-lg mx-auto">
        {/* Simple progress indicator showing 100% */}
        <SimpleProgressIndicator
          currentStep={steps.length + 1}
          totalSteps={steps.length + 1}
          stepLabels={[...steps.map((s) => s.title), 'Complete']}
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


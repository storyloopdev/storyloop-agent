import { setupStepRegistry } from './registry'
import { registerDefaultSteps } from './steps'
import type { SetupStatus } from './types'

// Register server-side steps at module initialization
// This ensures the registry is populated before any validation functions run
if (setupStepRegistry.getAll().length === 0) {
  registerDefaultSteps()
}

/**
 * Get the setup status for an organization
 */
export async function getSetupStatus(organizationId: string): Promise<SetupStatus> {
  const allSteps = setupStepRegistry.getOrderedSteps()
  const requiredSteps = setupStepRegistry.getRequiredSteps()
  const optionalSteps = setupStepRegistry.getOptionalSteps()

  // Validate each step
  const completedSteps: string[] = []
  for (const step of allSteps) {
    const isValid = await step.validate(organizationId)
    if (isValid) {
      completedSteps.push(step.id)
    }
  }

  const completedSet = new Set(completedSteps)
  const completedRequired = requiredSteps.filter((step) => completedSet.has(step.id))
  const progress = requiredSteps.length > 0 ? (completedRequired.length / requiredSteps.length) * 100 : 100
  const isComplete = completedRequired.length === requiredSteps.length

  const nextStepId = setupStepRegistry.getNextStepId(completedSteps)

  return {
    completedSteps,
    requiredSteps: requiredSteps.map((s) => s.id),
    optionalSteps: optionalSteps.map((s) => s.id),
    progress,
    isComplete,
    nextStepId,
  }
}

/**
 * Check if setup is complete (all required steps done)
 *
 * Uses the step registry to validate all required steps.
 * This ensures we follow the DRY principle and respect step dependencies.
 *
 * Note: Excludes the 'completion' step since it's a UI-only step, not a configuration requirement.
 */
export async function isSetupComplete(organizationId: string): Promise<boolean> {
  const requiredSteps = setupStepRegistry.getRequiredSteps()
    .filter(step => step.id !== 'completion') // Exclude UI-only completion step

  // Validate all required steps (except completion)
  for (const step of requiredSteps) {
    const isValid = await step.validate(organizationId)
    if (!isValid) {
      console.log('[isSetupComplete] Required step not complete:', step.id)
      return false
    }
  }

  console.log('[isSetupComplete] All required steps complete')
  return true
}


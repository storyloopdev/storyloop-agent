import { setupStepRegistry } from './registry'
import { setupService } from '@shared/services/setup.service'
import type { SetupStatus } from './types'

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
 */
export async function isSetupComplete(organizationId: string): Promise<boolean> {
  const status = await getSetupStatus(organizationId)
  return status.isComplete
}


import type { SetupStep, SetupStatus } from './types'

/**
 * Central registry for all setup steps
 * Steps can be registered dynamically, allowing extensibility
 */
class SetupStepRegistry {
  private steps: Map<string, SetupStep> = new Map()

  /**
   * Register a new setup step
   */
  register(step: SetupStep): void {
    if (this.steps.has(step.id)) {
      console.warn(`Step ${step.id} is already registered. Overwriting.`)
    }
    this.steps.set(step.id, step)
  }

  /**
   * Get a step by ID
   */
  get(stepId: string): SetupStep | undefined {
    return this.steps.get(stepId)
  }

  /**
   * Get all registered steps
   */
  getAll(): SetupStep[] {
    return Array.from(this.steps.values())
  }

  /**
   * Get all required steps
   */
  getRequiredSteps(): SetupStep[] {
    return this.getAll().filter((step) => step.required)
  }

  /**
   * Get all optional steps
   */
  getOptionalSteps(): SetupStep[] {
    return this.getAll().filter((step) => !step.required)
  }

  /**
   * Get steps in dependency order (topological sort)
   */
  getOrderedSteps(): SetupStep[] {
    const allSteps = this.getAll()
    const ordered: SetupStep[] = []
    const visited = new Set<string>()
    const visiting = new Set<string>()

    const visit = (step: SetupStep) => {
      if (visiting.has(step.id)) {
        console.warn(`Circular dependency detected involving step ${step.id}`)
        return
      }
      if (visited.has(step.id)) {
        return
      }

      visiting.add(step.id)

      // Visit dependencies first
      if (step.dependencies) {
        for (const depId of step.dependencies) {
          const depStep = this.get(depId)
          if (depStep) {
            visit(depStep)
          }
        }
      }

      visiting.delete(step.id)
      visited.add(step.id)
      ordered.push(step)
    }

    for (const step of allSteps) {
      if (!visited.has(step.id)) {
        visit(step)
      }
    }

    return ordered
  }

  /**
   * Get the next step ID based on completion status
   */
  getNextStepId(completedStepIds: string[]): string | null {
    const orderedSteps = this.getOrderedSteps()
    const completedSet = new Set(completedStepIds)

    // CRITICAL FIX: Special handling for completion step
    // The completion step should ONLY be shown after all other steps are complete or skipped
    // This ensures optional steps (metadata, clarity) are offered before completion

    // Find first incomplete step (excluding completion)
    for (const step of orderedSteps) {
      // Skip the completion step in this pass
      if (step.id === 'completion') {
        continue
      }

      if (!completedSet.has(step.id)) {
        // Check if dependencies are met
        if (!step.dependencies || step.dependencies.every((depId) => completedSet.has(depId))) {
          return step.id
        }
      }
    }

    // All non-completion steps are complete or skipped
    // Now check if completion step should be shown
    const completionStep = this.get('completion')
    if (completionStep && !completedSet.has('completion')) {
      // Check if its dependencies are met (required steps)
      if (!completionStep.dependencies || completionStep.dependencies.every((depId) => completedSet.has(depId))) {
        return 'completion'
      }
    }

    return null
  }

  /**
   * Check if a step's dependencies are satisfied
   */
  areDependenciesSatisfied(stepId: string, completedStepIds: string[]): boolean {
    const step = this.get(stepId)
    if (!step || !step.dependencies) {
      return true
    }

    const completedSet = new Set(completedStepIds)
    return step.dependencies.every((depId) => completedSet.has(depId))
  }
}

// Export singleton instance
export const setupStepRegistry = new SetupStepRegistry()

/**
 * Convenience function to register a step
 */
export function registerStep(step: SetupStep): void {
  setupStepRegistry.register(step)
}


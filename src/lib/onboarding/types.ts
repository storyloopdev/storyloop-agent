import type { ReactNode } from 'react'

/**
 * Layout variant for step presentation
 * - narrow: Centered card with max-w-lg (profile, organization setup)
 * - wide: Full-width card with max-w-4xl (ADO config, complex forms)
 */
export type StepLayout = 'narrow' | 'wide'

/**
 * Step definition for the setup wizard
 */
export interface SetupStep {
  /** Unique identifier for the step */
  id: string
  /** Display title */
  title: string
  /** Description shown in progress indicator */
  description?: string
  /** Whether this step is required to proceed to main app */
  required: boolean
  /** React component to render for this step */
  component: React.ComponentType<SetupStepProps>
  /** Async function to validate if step is complete */
  validate: (organizationId: string) => Promise<boolean>
  /** Step IDs that must be completed before this step */
  dependencies?: string[]
  /** Whether step can be skipped (only applies to optional steps) */
  skippable?: boolean
  /** Layout variant for this step (defaults to 'wide') */
  layout?: StepLayout
  /**
   * Whether this step should be included in setup completion validation
   * Set to false for UI-only steps (e.g., completion/success pages) that don't represent actual configuration
   * Defaults to true
   */
  includeInSetupValidation?: boolean
}

/**
 * Props passed to each step component
 */
export interface SetupStepProps {
  /** Current organization ID */
  organizationId: string
  /** Initial configuration data (fetched on server) */
  initialConfig?: unknown
  /** Callback when step is completed */
  onComplete: () => void
  /** Callback when step is skipped (only for optional steps) */
  onSkip?: () => void
  /** Whether step can be skipped */
  canSkip: boolean
  /** Whether step is required */
  isRequired: boolean
}

/**
 * Setup status for an organization
 */
export interface SetupStatus {
  /** IDs of completed steps */
  completedSteps: string[]
  /** IDs of required steps */
  requiredSteps: string[]
  /** IDs of optional steps */
  optionalSteps: string[]
  /** Progress percentage (0-100) based on required steps */
  progress: number
  /** Whether all required steps are complete */
  isComplete: boolean
  /** Next step ID to show, or null if complete */
  nextStepId: string | null
}


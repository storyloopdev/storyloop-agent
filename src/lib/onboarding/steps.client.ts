/**
 * Client-side step definitions
 *
 * This file registers setup steps for client components.
 * The registry is used only for UI flow and navigation.
 * Validation and persistence happen via server actions in step components.
 */

import { registerStep } from './registry'

// Import step components
import { ProfileStep } from '@/components/onboarding/steps/profile-step'
import { OrganizationStep } from '@/components/onboarding/steps/organization-step'
import { ADOConnectionStep } from '@/components/onboarding/steps/ado-connection-step'
import { MetadataStep } from '@/components/onboarding/steps/metadata-step'
import { ClarityStep } from '@/components/onboarding/steps/clarity-step'
import { CompletionStep } from '@/components/onboarding/steps/completion-step'

/**
 * Stub validation function
 * Steps handle their own validation via server actions, not during navigation
 */
const noValidation = async () => false

/**
 * Register all default steps for client components
 */
export function registerDefaultStepsClient(): void {
  // Step 1: Complete Profile (narrow layout)
  registerStep({
    id: 'profile',
    title: 'Complete Profile',
    description: 'Set up your account information',
    required: true,
    component: ProfileStep,
    validate: noValidation,
    layout: 'narrow',
  })

  // Step 2: Create Organization (narrow layout)
  registerStep({
    id: 'organization',
    title: 'Organization',
    description: 'Create your team workspace',
    required: true,
    component: OrganizationStep,
    validate: noValidation,
    dependencies: ['profile'],
    layout: 'narrow',
  })

  // Step 3: Azure DevOps Connection (narrow layout - required)
  registerStep({
    id: 'ado-connection',
    title: 'Connect Azure DevOps',
    description: 'Connect your Azure DevOps workspace',
    required: true,
    component: ADOConnectionStep,
    validate: noValidation,
    dependencies: ['organization'],
    layout: 'narrow',
  })

  // Step 4: Metadata Fields (narrow layout - optional but not skippable)
  // Users always make a choice here (either accept defaults or customize)
  registerStep({
    id: 'metadata',
    title: 'Configure Metadata',
    description: 'Choose which fields reviewers see',
    required: false,
    component: MetadataStep,
    validate: noValidation,
    dependencies: ['ado-connection'],
    skippable: false, // Not skippable - user always makes a choice (defaults or custom)
    layout: 'narrow',
  })

  // Step 5: Clarity Configuration (narrow layout - optional)
  registerStep({
    id: 'clarity',
    title: 'Clarity Scoring',
    description: 'Set up AI-powered clarity scoring',
    required: false,
    component: ClarityStep,
    validate: noValidation,
    dependencies: ['ado-connection'],
    skippable: true,
    layout: 'narrow',
  })

  // Step 6: Completion (required - acts as final step)
  registerStep({
    id: 'completion',
    title: 'Complete',
    description: 'Setup complete',
    required: true,
    component: CompletionStep,
    validate: noValidation,
    dependencies: ['profile', 'organization', 'ado-connection'], // Only required steps as dependencies
    layout: 'narrow',
  })
}

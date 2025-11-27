/**
 * Client-side step definitions
 *
 * This file registers setup steps for client components.
 * The registry is used only for UI flow and navigation.
 * Validation and persistence happen via server actions in step components.
 */

import { registerStep } from './registry'

// Import step components
import { ProfileStep } from '@/app/(onboarding)/onboarding/_components/steps/profile-step'
import { WorkspaceStep } from '@/app/(onboarding)/onboarding/_components/steps/workspace-step'
import { ADOConnectionStep } from '@/app/(onboarding)/onboarding/_components/steps/ado-connection-step'
import { MetadataStep } from '@/app/(onboarding)/onboarding/_components/steps/metadata-step'
import { SuggestionStep } from '@/app/(onboarding)/onboarding/_components/steps/suggestion-step'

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

  // Step 2: Create Workspace (narrow layout)
  registerStep({
    id: 'workspace',
    title: 'Workspace',
    description: 'Create your team workspace',
    required: true,
    component: WorkspaceStep,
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
    dependencies: ['workspace'],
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

  // Step 5: Azure OpenAI Configuration (narrow layout - required)
  registerStep({
    id: 'suggestion',
    title: 'Connect Azure OpenAI',
    description: 'Required to enable AI-powered suggestions',
    required: true,
    component: SuggestionStep,
    validate: noValidation,
    dependencies: ['ado-connection'],
    skippable: false,
    layout: 'narrow',
  })

  // Note: Completion is NOT a step - it's a terminal UI state shown by the wizard
  // When getNextStepId() returns null, the wizard renders the CompletionStep component
}

/**
 * Step definitions and registration
 *
 * This file registers all setup steps with the registry.
 * New steps can be added here or registered dynamically elsewhere.
 */

import { registerStep } from './registry'
import type { SetupStep } from './types'

// Import step components
import { ADOConnectionStep } from '@/app/(onboarding)/onboarding/_components/steps/ado-connection-step'
import { MetadataStep } from '@/app/(onboarding)/onboarding/_components/steps/metadata-step'
import { SuggestionStep } from '@/app/(onboarding)/onboarding/_components/steps/suggestion-step'

// Import validation functions
import { setupService } from '@shared/services/setup.service'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'setup-steps' })

/**
 * Validate profile completion (username and name in user_metadata)
 */
async function validateProfile(_workspaceId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return false

  const metadata = user.user_metadata
  const hasProfile = Boolean(metadata?.username && metadata?.name)

  logger.debug('Validating profile', { hasProfile, username: metadata?.username, name: metadata?.name })
  return hasProfile
}

/**
 * Validate workspace exists
 */
async function validateWorkspace(workspaceId: string): Promise<boolean> {
  const workspace = await findWorkspaceById(workspaceId)
  logger.debug('Validating workspace', { hasWorkspace: !!workspace, workspaceId: workspaceId.substring(0, 8) + '...' })
  return Boolean(workspace)
}

/**
 * Validate ADO connection step
 */
async function validateADOConnection(workspaceId: string): Promise<boolean> {
  return await setupService.isADOConfigured(workspaceId)
}

/**
 * Validate metadata step (always true - optional step)
 */
async function validateMetadata(workspaceId: string): Promise<boolean> {
  const config = await setupService.getConfiguration(workspaceId)
  return !!config?.metadata_fields && config.metadata_fields.length > 0
}

/**
 * Validate Azure OpenAI configuration (required for AI suggestions)
 */
async function validateSuggestion(workspaceId: string): Promise<boolean> {
  return await setupService.hasSuggestionConfiguration(workspaceId)
}


/**
 * Register all default steps
 * This function should be called during app initialization
 */
export function registerDefaultSteps(): void {
  logger.debug('Registering default setup steps')

  // Step 1: Complete Profile (required)
  registerStep({
    id: 'profile',
    title: 'Complete Profile',
    description: 'Set up your account information',
    required: true,
    component: ADOConnectionStep, // Placeholder - not used on server
    validate: validateProfile,
  })

  // Step 2: Create Workspace (required)
  registerStep({
    id: 'workspace',
    title: 'Workspace',
    description: 'Create your team workspace',
    required: true,
    component: ADOConnectionStep, // Placeholder - not used on server
    validate: validateWorkspace,
    dependencies: ['profile'],
  })

  // Step 3: Azure DevOps Connection (required)
  registerStep({
    id: 'ado-connection',
    title: 'Connect Azure DevOps',
    description: 'Connect your Azure DevOps workspace',
    required: true,
    component: ADOConnectionStep,
    validate: validateADOConnection,
    dependencies: ['workspace'],
  })

  // Step 4: Metadata Fields (optional but not skippable)
  // Users always make a choice here (either accept defaults or customize)
  registerStep({
    id: 'metadata',
    title: 'Configure Metadata',
    description: 'Choose which fields reviewers see',
    required: false,
    component: MetadataStep,
    validate: validateMetadata,
    dependencies: ['ado-connection'],
    skippable: false, // Not skippable - user always makes a choice (defaults or custom)
  })

  // Step 5: Azure OpenAI Configuration (required)
  registerStep({
    id: 'suggestion',
    title: 'Connect Azure OpenAI',
    description: 'Required to enable AI-powered suggestions',
    required: true,
    component: SuggestionStep,
    validate: validateSuggestion,
    dependencies: ['ado-connection'],
    skippable: false,
  })

  // Note: Completion is NOT a step - it's a terminal UI state shown by the wizard
  // When getNextStepId() returns null, the wizard renders the CompletionStep component

  logger.debug('Setup steps registered', {
    stepCount: 5,
    steps: ['profile', 'workspace', 'ado-connection', 'metadata', 'suggestion']
  })
}


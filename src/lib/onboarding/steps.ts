/**
 * Step definitions and registration
 *
 * This file registers all setup steps with the registry.
 * New steps can be added here or registered dynamically elsewhere.
 */

import { registerStep } from './registry'
import type { SetupStep } from './types'

// Import step components
import { ADOConnectionStep } from '@/components/onboarding/steps/ado-connection-step'
import { MetadataStep } from '@/components/onboarding/steps/metadata-step'
import { ClarityStep } from '@/components/onboarding/steps/clarity-step'
import { CompletionStep } from '@/components/onboarding/steps/completion-step'

// Import validation functions
import { setupService } from '@shared/services/setup.service'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { findOrganizationById } from '@/lib/db/queries/organizations'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'setup-steps' })

/**
 * Validate profile completion (username and name in user_metadata)
 */
async function validateProfile(_organizationId: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return false

  const metadata = user.user_metadata
  const hasProfile = Boolean(metadata?.username && metadata?.name)

  logger.debug('Validating profile', { hasProfile, username: metadata?.username, name: metadata?.name })
  return hasProfile
}

/**
 * Validate organization exists
 */
async function validateOrganization(organizationId: string): Promise<boolean> {
  const org = await findOrganizationById(organizationId)
  logger.debug('Validating organization', { hasOrg: !!org, organizationId: organizationId.substring(0, 8) + '...' })
  return Boolean(org)
}

/**
 * Validate ADO connection step
 */
async function validateADOConnection(organizationId: string): Promise<boolean> {
  return await setupService.isADOConfigured(organizationId)
}

/**
 * Validate metadata step (always true - optional step)
 */
async function validateMetadata(organizationId: string): Promise<boolean> {
  const config = await setupService.getConfiguration(organizationId)
  return !!config?.metadata_fields && config.metadata_fields.length > 0
}

/**
 * Validate clarity step (always true - optional step)
 */
async function validateClarity(organizationId: string): Promise<boolean> {
  return await setupService.hasClarityConfiguration(organizationId)
}

/**
 * Validate completion step (always returns false - never "pre-completed")
 * This ensures the completion step always shows when dependencies are met
 */
async function validateCompletion(_organizationId: string): Promise<boolean> {
  return false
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

  // Step 2: Create Organization (required)
  registerStep({
    id: 'organization',
    title: 'Organization',
    description: 'Create your team workspace',
    required: true,
    component: ADOConnectionStep, // Placeholder - not used on server
    validate: validateOrganization,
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
    dependencies: ['organization'],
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

  // Step 5: Clarity Configuration (optional)
  registerStep({
    id: 'clarity',
    title: 'Configure Clarity AI',
    description: 'Set up AI-powered clarity scoring',
    required: false,
    component: ClarityStep,
    validate: validateClarity,
    dependencies: ['ado-connection'],
    skippable: true,
  })

  // Step 6: Completion (required for wizard flow, but excluded from isSetupComplete check)
  registerStep({
    id: 'completion',
    title: 'Complete',
    description: 'Setup complete',
    required: true, // Required in wizard flow to always show this step
    component: CompletionStep,
    validate: validateCompletion, // Always returns false so it's never "pre-completed"
    dependencies: ['profile', 'organization', 'ado-connection'], // Only required steps as dependencies
    includeInSetupValidation: false, // UI-only step - not a configuration requirement
  })

  logger.debug('Setup steps registered', {
    stepCount: 6,
    steps: ['profile', 'organization', 'ado-connection', 'metadata', 'clarity', 'completion']
  })
}


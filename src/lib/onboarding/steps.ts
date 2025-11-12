/**
 * Step definitions and registration
 * 
 * This file registers all setup steps with the registry.
 * New steps can be added here or registered dynamically elsewhere.
 */

import { registerStep } from './registry'
import type { SetupStep } from './types'

// Import step components (will be created)
import { WelcomeStep } from '@/components/onboarding/steps/welcome-step'
import { ADOConnectionStep } from '@/components/onboarding/steps/ado-connection-step'
import { MetadataStep } from '@/components/onboarding/steps/metadata-step'
import { ClarityStep } from '@/components/onboarding/steps/clarity-step'
import { CompleteStep } from '@/components/onboarding/steps/complete-step'

// Import validation functions
import { setupService } from '@shared/services/setup.service'
import { getCurrentOrganizationId } from '@/lib/organization/context'

/**
 * Validate organization step
 */
async function validateOrganization(organizationId: string): Promise<boolean> {
  return !!organizationId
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
 * Register all default steps
 * This function should be called during app initialization
 */
export function registerDefaultSteps(): void {
  // Step 1: Welcome (informational, not required)
  registerStep({
    id: 'welcome',
    title: 'Welcome',
    description: 'Get started with adno',
    required: false,
    component: WelcomeStep,
    validate: async () => true, // Always considered complete
    skippable: true,
  })

  // Step 2: Organization (required, but usually auto-created)
  // Note: Organization step is handled by the organization onboarding gate
  // This step is mainly for validation purposes
  registerStep({
    id: 'organization',
    title: 'Organization',
    description: 'Set up your organization',
    required: true,
    component: WelcomeStep, // Organization is handled separately, use welcome as placeholder
    validate: validateOrganization,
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

  // Step 4: Metadata Fields (optional)
  registerStep({
    id: 'metadata',
    title: 'Configure Metadata',
    description: 'Choose which fields reviewers see',
    required: false,
    component: MetadataStep,
    validate: validateMetadata,
    dependencies: ['ado-connection'],
    skippable: true,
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

  // Step 6: Complete (informational)
  registerStep({
    id: 'complete',
    title: 'Complete',
    description: 'Setup complete',
    required: false,
    component: CompleteStep,
    validate: async () => true,
    dependencies: ['ado-connection'], // Only show after ADO is configured
  })
}


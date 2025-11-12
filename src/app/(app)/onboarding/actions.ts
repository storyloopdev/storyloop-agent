'use server'

import { authActionWithOrg } from '@/lib/actions'
import { setupService } from '@shared/services/setup.service'

/**
 * Get configuration for the current organization
 */
export const getConfiguration = authActionWithOrg.action(async ({ ctx }) => {
  const config = await setupService.getConfiguration(ctx.organizationId)
  return {
    config: config ? {
      organization: config.organization || null,
      project: config.project || null,
      metadata_fields: config.metadata_fields || [],
      clarity_endpoint: config.clarity_endpoint || null,
      clarity_deployment: config.clarity_deployment || null,
      clarity_rules: config.clarity_rules || [],
      clarity_api_key_encrypted: config.clarity_api_key_encrypted ? '***' : null, // Don't expose actual key
    } : null,
  }
})


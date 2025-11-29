import { z } from 'zod'

/**
 * Schema for Azure DevOps connection configuration
 * Used in settings page to configure/update ADO connection
 * Note: Metadata fields are now configured separately via MetadataFieldsConfig
 */
export const SetupConnectionSchema = z.object({
  organization: z
    .string()
    .min(1, 'Organization is required')
    .max(100, 'Organization name too long')
    .regex(/^[a-zA-Z0-9-]+$/, 'Invalid Azure DevOps organization name format'),
  project: z.string().min(1, 'Project is required').max(100, 'Project name too long'),
  patToken: z
    .string()
    .min(52, 'PAT token appears to be invalid (too short)')
    .max(200, 'PAT token too long')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  suggestionEndpoint: z
    .string()
    .url('Enter a valid Azure OpenAI endpoint URL (e.g., https://demo.openai.azure.com/)')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  suggestionDeployment: z
    .string()
    .min(1, 'Deployment name is required when Azure OpenAI is configured')
    .max(100, 'Deployment name too long')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  suggestionApiKey: z
    .string()
    .min(20, 'API key appears too short')
    .max(128, 'API key appears too long')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  suggestionEnabled: z.boolean().optional(),
})

/**
 * Complete setup schema (for old setup wizard if still in use)
 */
export const CompleteSetupSchema = SetupConnectionSchema.extend({
  patToken: z
    .string()
    .min(52, 'PAT token appears to be invalid (too short)')
    .max(200, 'PAT token too long'),
  adminName: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  adminEmail: z.string().email('Invalid email address'),
  adminPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password too long'),
})

type SetupConnectionParsed = z.infer<typeof SetupConnectionSchema>

export const transformSetupConnectionInput = (
  input: SetupConnectionParsed,
): {
  organization: string
  project: string
  patToken?: string
  suggestionEndpoint?: string
  suggestionDeployment?: string
  suggestionApiKey?: string
  suggestionEnabled?: boolean
} => {
  return {
    organization: input.organization,
    project: input.project,
    patToken: input.patToken,
    suggestionEndpoint: input.suggestionEndpoint,
    suggestionDeployment: input.suggestionDeployment,
    suggestionApiKey: input.suggestionApiKey,
    suggestionEnabled: input.suggestionEnabled,
  }
}

export type SetupConnectionInput = ReturnType<typeof transformSetupConnectionInput>
export type CompleteSetupInput = z.infer<typeof CompleteSetupSchema>

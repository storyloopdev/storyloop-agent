import { z } from 'zod'

import { DEFAULT_METADATA_FIELDS, METADATA_FIELD_IDS } from '../metadata'
import { CLARITY_RULE_IDS } from '../clarity/rules'

const MetadataFieldEnum = z.enum(METADATA_FIELD_IDS)
const ClarityRuleEnum = z.enum(
  CLARITY_RULE_IDS as [typeof CLARITY_RULE_IDS[number], ...typeof CLARITY_RULE_IDS[number][]],
)

type MetadataFieldEnumType = z.infer<typeof MetadataFieldEnum>

/**
 * Schema for Azure DevOps connection configuration
 * Used in settings page to configure/update ADO connection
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
  metadataFields: z.array(MetadataFieldEnum).optional(),
  clarityEndpoint: z
    .string()
    .url('Enter a valid Azure OpenAI endpoint URL (e.g., https://demo.openai.azure.com/)')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  clarityDeployment: z
    .string()
    .min(1, 'Deployment name is required when Azure OpenAI is configured')
    .max(100, 'Deployment name too long')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  clarityApiKey: z
    .string()
    .min(20, 'API key appears too short')
    .max(128, 'API key appears too long')
    .optional()
    .or(z.literal(''))
    .transform((value) => (value ? value : undefined)),
  clarityRules: z.array(ClarityRuleEnum).optional(),
  clarityEnabled: z.boolean().optional(),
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
}).transform((data) => ({
  ...data,
  metadataFields: data.metadataFields ?? DEFAULT_METADATA_FIELDS,
}))

type SetupConnectionParsed = z.infer<typeof SetupConnectionSchema>

export const transformSetupConnectionInput = (
  input: SetupConnectionParsed,
): {
  organization: string
  project: string
  patToken?: string
  metadataFields: MetadataFieldEnumType[]
  clarityEndpoint?: string
  clarityDeployment?: string
  clarityApiKey?: string
  clarityRules?: typeof CLARITY_RULE_IDS[number][]
  clarityEnabled?: boolean
} => {
  const selected = input.metadataFields ?? DEFAULT_METADATA_FIELDS
  const unique = Array.from(new Set(selected))
  const claritySelected = input.clarityRules ? Array.from(new Set(input.clarityRules)) : undefined
  return {
    organization: input.organization,
    project: input.project,
    patToken: input.patToken,
    metadataFields: unique,
    clarityEndpoint: input.clarityEndpoint,
    clarityDeployment: input.clarityDeployment,
    clarityApiKey: input.clarityApiKey,
    clarityRules: claritySelected,
    clarityEnabled: input.clarityEnabled,
  }
}

export type SetupConnectionInput = ReturnType<typeof transformSetupConnectionInput>
export type CompleteSetupInput = z.infer<typeof CompleteSetupSchema>

import { z } from 'zod'

import { DEFAULT_METADATA_FIELDS, METADATA_FIELD_IDS } from '../metadata'
import { SUGGESTION_RULE_IDS } from '../suggestion/rules'

const MetadataFieldEnum = z.enum(METADATA_FIELD_IDS)
const SuggestionRuleEnum = z.enum(
  SUGGESTION_RULE_IDS as [typeof SUGGESTION_RULE_IDS[number], ...typeof SUGGESTION_RULE_IDS[number][]],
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
  suggestionRules: z.array(SuggestionRuleEnum).optional(),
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
  suggestionEndpoint?: string
  suggestionDeployment?: string
  suggestionApiKey?: string
  suggestionRules?: typeof SUGGESTION_RULE_IDS[number][]
  suggestionEnabled?: boolean
} => {
  const selected = input.metadataFields ?? DEFAULT_METADATA_FIELDS
  const unique = Array.from(new Set(selected))
  const suggestionSelected = input.suggestionRules ? Array.from(new Set(input.suggestionRules)) : undefined
  return {
    organization: input.organization,
    project: input.project,
    patToken: input.patToken,
    metadataFields: unique,
    suggestionEndpoint: input.suggestionEndpoint,
    suggestionDeployment: input.suggestionDeployment,
    suggestionApiKey: input.suggestionApiKey,
    suggestionRules: suggestionSelected,
    suggestionEnabled: input.suggestionEnabled,
  }
}

export type SetupConnectionInput = ReturnType<typeof transformSetupConnectionInput>
export type CompleteSetupInput = z.infer<typeof CompleteSetupSchema>

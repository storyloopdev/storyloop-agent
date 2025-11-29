/**
 * Configurable Review Fields Module
 *
 * Provides types, validation, and utilities for workspace-configurable
 * review fields sourced from Azure DevOps.
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/** Maximum number of review fields per workspace */
export const MAX_REVIEW_FIELDS = 5

/** Minimum characters required to trigger field search */
export const MIN_SEARCH_CHARS = 3

/** Maximum search results to return */
export const MAX_SEARCH_RESULTS = 15

/** Debounce delay for search input (ms) */
export const SEARCH_DEBOUNCE_MS = 300

/** Azure DevOps field types allowed for review */
export const ALLOWED_ADO_FIELD_TYPES = ['string', 'html', 'plainText'] as const

export type AllowedAdoFieldType = (typeof ALLOWED_ADO_FIELD_TYPES)[number]

// ============================================================================
// TYPES
// ============================================================================

/**
 * Configuration for a single review field
 */
export interface ReviewFieldConfig {
  /** Unique identifier derived from ADO reference name */
  id: string
  /** Azure DevOps field reference name (e.g., 'System.Description') */
  adoReferenceName: string
  /** Display label for the field */
  label: string
  /** ADO field type */
  type: AllowedAdoFieldType
  /** Priority order for review (1 = first) */
  priority: number
}

/**
 * Result from ADO field search
 */
export interface ADOFieldSearchResult {
  /** Azure DevOps field reference name */
  referenceName: string
  /** Display name from Azure DevOps */
  name: string
  /** Field type in ADO */
  type: string
  /** Whether this field type is allowed for review */
  isAllowedForReview: boolean
  /** Field description if available */
  description?: string
}

/**
 * Field definition from Azure DevOps API
 */
export interface ADOFieldDefinition {
  referenceName: string
  name: string
  type: string
  readOnly: boolean
  description?: string
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a value is an allowed ADO field type
 */
export function isAllowedFieldType(value: string): value is AllowedAdoFieldType {
  return (ALLOWED_ADO_FIELD_TYPES as readonly string[]).includes(value.toLowerCase())
}

/**
 * Type guard to check if a value is a valid ReviewFieldConfig
 */
export function isReviewFieldConfig(value: unknown): value is ReviewFieldConfig {
  if (!value || typeof value !== 'object') return false

  const obj = value as Record<string, unknown>

  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.adoReferenceName === 'string' &&
    obj.adoReferenceName.length > 0 &&
    typeof obj.label === 'string' &&
    obj.label.length > 0 &&
    typeof obj.type === 'string' &&
    isAllowedFieldType(obj.type) &&
    typeof obj.priority === 'number' &&
    obj.priority >= 1 &&
    obj.priority <= MAX_REVIEW_FIELDS
  )
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validates and normalizes an array of review field configs
 * Returns only valid configs, enforcing max limit
 */
export function validateReviewFields(fields: unknown): ReviewFieldConfig[] {
  if (!Array.isArray(fields)) {
    return []
  }

  const valid = fields.filter(isReviewFieldConfig)

  if (valid.length > MAX_REVIEW_FIELDS) {
    return valid.slice(0, MAX_REVIEW_FIELDS)
  }

  return valid
}

/**
 * Checks if review fields are configured for a workspace
 */
export function hasReviewFieldsConfigured(fields: unknown): boolean {
  const validated = validateReviewFields(fields)
  return validated.length > 0
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Generates a unique ID from an ADO reference name
 * e.g., "System.Description" -> "system_description"
 */
export function generateFieldId(adoReferenceName: string): string {
  return adoReferenceName.toLowerCase().replace(/[^a-z0-9]+/g, '_')
}

/**
 * Gets configured field IDs as an array
 */
export function getConfiguredFieldIds(fields: ReviewFieldConfig[]): string[] {
  return fields.map((f) => f.id)
}

/**
 * Gets ADO reference names from configured fields
 */
export function getConfiguredAdoFieldNames(fields: ReviewFieldConfig[]): string[] {
  return fields.map((f) => f.adoReferenceName)
}

/**
 * Checks if a specific field is configured
 */
export function isFieldConfigured(fieldId: string, fields: ReviewFieldConfig[]): boolean {
  return fields.some((f) => f.id === fieldId)
}

/**
 * Gets a field config by ID
 */
export function getFieldConfig(fieldId: string, fields: ReviewFieldConfig[]): ReviewFieldConfig | null {
  return fields.find((f) => f.id === fieldId) ?? null
}

/**
 * Gets the display label for a field ID
 */
export function getFieldLabel(fieldId: string, fields: ReviewFieldConfig[]): string {
  const config = getFieldConfig(fieldId, fields)
  return config?.label ?? fieldId
}

/**
 * Creates a new field config from an ADO search result
 */
export function createFieldConfig(
  result: ADOFieldSearchResult,
  existingFields: ReviewFieldConfig[]
): ReviewFieldConfig {
  return {
    id: generateFieldId(result.referenceName),
    adoReferenceName: result.referenceName,
    label: result.name,
    type: result.type.toLowerCase() as AllowedAdoFieldType,
    priority: existingFields.length + 1,
  }
}

/**
 * Recalculates priorities after field removal
 */
export function recalculatePriorities(fields: ReviewFieldConfig[]): ReviewFieldConfig[] {
  return fields.map((field, index) => ({
    ...field,
    priority: index + 1,
  }))
}

/**
 * Adds a field to the configuration
 * Returns null if max fields reached or field already exists
 */
export function addField(
  result: ADOFieldSearchResult,
  existingFields: ReviewFieldConfig[]
): ReviewFieldConfig[] | null {
  if (existingFields.length >= MAX_REVIEW_FIELDS) {
    return null
  }

  const fieldId = generateFieldId(result.referenceName)
  if (existingFields.some((f) => f.id === fieldId)) {
    return null
  }

  const newField = createFieldConfig(result, existingFields)
  return [...existingFields, newField]
}

/**
 * Removes a field from the configuration
 */
export function removeField(fieldId: string, existingFields: ReviewFieldConfig[]): ReviewFieldConfig[] {
  const filtered = existingFields.filter((f) => f.id !== fieldId)
  return recalculatePriorities(filtered)
}

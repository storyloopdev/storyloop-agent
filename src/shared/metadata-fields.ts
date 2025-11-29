/**
 * Configurable Metadata Fields Module
 *
 * Provides types, validation, and utilities for workspace-configurable
 * metadata fields sourced from Azure DevOps.
 *
 * Metadata fields provide contextual information during review (not content to be reviewed).
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/** Maximum number of metadata fields per workspace */
export const MAX_METADATA_FIELDS = 5

/** Minimum characters required to trigger field search */
export const MIN_SEARCH_CHARS = 3

/** Maximum search results to return */
export const MAX_SEARCH_RESULTS = 15

/** Debounce delay for search input (ms) */
export const SEARCH_DEBOUNCE_MS = 300

/**
 * Azure DevOps field types allowed for metadata
 *
 * Unlike review fields (string, html, plainText for text content),
 * metadata fields support broader types for contextual information:
 * - integer: Work Item ID, numeric fields
 * - string: State, work item type, tags
 * - treePath: Area Path, Iteration Path
 * - dateTime: Created Date, Changed Date
 * - identity: Assigned To, Created By
 * - boolean: Custom boolean fields
 * - double: Numeric estimates
 */
export const ALLOWED_METADATA_FIELD_TYPES = [
  'integer',
  'string',
  'treePath',
  'dateTime',
  'identity',
  'boolean',
  'double',
] as const

export type AllowedMetadataFieldType = (typeof ALLOWED_METADATA_FIELD_TYPES)[number]

// ============================================================================
// TYPES
// ============================================================================

/**
 * Configuration for a single metadata field
 */
export interface MetadataFieldConfig {
  /** Unique identifier derived from ADO reference name */
  id: string
  /** Azure DevOps field reference name (e.g., 'System.AssignedTo') */
  adoReferenceName: string
  /** Display label for the field */
  label: string
  /** ADO field type */
  type: AllowedMetadataFieldType
  /** Priority order for display (1 = first) */
  priority: number
}

/**
 * Result from ADO field search for metadata
 */
export interface MetadataFieldSearchResult {
  /** Azure DevOps field reference name */
  referenceName: string
  /** Display name from Azure DevOps */
  name: string
  /** Field type in ADO */
  type: string
  /** Whether this field type is allowed for metadata */
  isAllowedForMetadata: boolean
  /** Field description if available */
  description?: string
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a value is an allowed metadata field type
 */
export function isAllowedMetadataFieldType(value: string): value is AllowedMetadataFieldType {
  return (ALLOWED_METADATA_FIELD_TYPES as readonly string[]).includes(value.toLowerCase())
}

/**
 * Type guard to check if a value is a valid MetadataFieldConfig
 */
export function isMetadataFieldConfig(value: unknown): value is MetadataFieldConfig {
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
    isAllowedMetadataFieldType(obj.type) &&
    typeof obj.priority === 'number' &&
    obj.priority >= 1 &&
    obj.priority <= MAX_METADATA_FIELDS
  )
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validates and normalizes an array of metadata field configs
 * Returns only valid configs, enforcing max limit
 */
export function validateMetadataFields(fields: unknown): MetadataFieldConfig[] {
  if (!Array.isArray(fields)) {
    return []
  }

  const valid = fields.filter(isMetadataFieldConfig)

  if (valid.length > MAX_METADATA_FIELDS) {
    return valid.slice(0, MAX_METADATA_FIELDS)
  }

  return valid
}

/**
 * Checks if metadata fields are configured for a workspace
 */
export function hasMetadataFieldsConfigured(fields: unknown): boolean {
  const validated = validateMetadataFields(fields)
  return validated.length > 0
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Generates a unique ID from an ADO reference name
 * e.g., "System.AssignedTo" -> "system_assignedto"
 */
export function generateFieldId(adoReferenceName: string): string {
  return adoReferenceName.toLowerCase().replace(/[^a-z0-9]+/g, '_')
}

/**
 * Gets configured field IDs as an array
 */
export function getConfiguredFieldIds(fields: MetadataFieldConfig[]): string[] {
  return fields.map((f) => f.id)
}

/**
 * Gets ADO reference names from configured fields
 */
export function getConfiguredAdoFieldNames(fields: MetadataFieldConfig[]): string[] {
  return fields.map((f) => f.adoReferenceName)
}

/**
 * Checks if a specific field is configured
 */
export function isFieldConfigured(fieldId: string, fields: MetadataFieldConfig[]): boolean {
  return fields.some((f) => f.id === fieldId)
}

/**
 * Gets a field config by ID
 */
export function getFieldConfig(fieldId: string, fields: MetadataFieldConfig[]): MetadataFieldConfig | null {
  return fields.find((f) => f.id === fieldId) ?? null
}

/**
 * Gets the display label for a field ID
 */
export function getFieldLabel(fieldId: string, fields: MetadataFieldConfig[]): string {
  const config = getFieldConfig(fieldId, fields)
  return config?.label ?? fieldId
}

/**
 * Creates a new field config from a metadata search result
 */
export function createFieldConfig(
  result: MetadataFieldSearchResult,
  existingFields: MetadataFieldConfig[]
): MetadataFieldConfig {
  return {
    id: generateFieldId(result.referenceName),
    adoReferenceName: result.referenceName,
    label: result.name,
    type: result.type.toLowerCase() as AllowedMetadataFieldType,
    priority: existingFields.length + 1,
  }
}

/**
 * Recalculates priorities after field removal
 */
export function recalculatePriorities(fields: MetadataFieldConfig[]): MetadataFieldConfig[] {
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
  result: MetadataFieldSearchResult,
  existingFields: MetadataFieldConfig[]
): MetadataFieldConfig[] | null {
  if (existingFields.length >= MAX_METADATA_FIELDS) {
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
export function removeField(fieldId: string, existingFields: MetadataFieldConfig[]): MetadataFieldConfig[] {
  const filtered = existingFields.filter((f) => f.id !== fieldId)
  return recalculatePriorities(filtered)
}

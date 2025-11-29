/**
 * Exclusions Module
 *
 * Provides types, validation, and evaluation for workspace-configurable
 * exclusions that filter candidates during review. Exclusions skip candidates
 * that don't meet quality criteria (e.g., empty fields, placeholder text).
 *
 * This module is runtime-agnostic and can be used in:
 * - Next.js server components
 * - Next.js client components
 * - Background workers
 * - Database migrations (validation logic mirrors SQL function)
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/** Maximum length for text in CONTAINS/DOES_NOT_CONTAIN exclusions */
export const MAX_EXCLUSION_TEXT_LENGTH = 200

/** Default case sensitivity for text matching */
export const DEFAULT_CASE_SENSITIVE = false

/** Allowed exclusion types */
export const EXCLUSION_TYPES = ['IS_EMPTY', 'IS_NOT_EMPTY', 'CONTAINS', 'DOES_NOT_CONTAIN'] as const

export type ExclusionType = (typeof EXCLUSION_TYPES)[number]

// ============================================================================
// TYPES
// ============================================================================

/**
 * Parameters for exclusions that don't need additional config
 */
export interface EmptyParams {
  type: 'IS_EMPTY'
}

export interface NotEmptyParams {
  type: 'IS_NOT_EMPTY'
}

/**
 * Parameters for text-based exclusions
 */
export interface ContainsParams {
  type: 'CONTAINS'
  text: string
  caseSensitive: boolean
}

export interface DoesNotContainParams {
  type: 'DOES_NOT_CONTAIN'
  text: string
  caseSensitive: boolean
}

export type ExclusionParams = EmptyParams | NotEmptyParams | ContainsParams | DoesNotContainParams

/**
 * Configuration for a single exclusion
 */
export interface ExclusionConfig {
  /** Unique identifier for this exclusion */
  id: string
  /** Type of exclusion */
  type: ExclusionType
  /** ID of the review field to evaluate */
  fieldId: string
  /** Whether this exclusion is active */
  enabled: boolean
  /** Type-specific parameters */
  params?: ExclusionParams
}

/**
 * Result from evaluating an exclusion against content
 */
export interface ExclusionEvaluationResult {
  /** ID of the exclusion that was evaluated */
  exclusionId: string
  /** Whether the exclusion matched (true = candidate should be skipped) */
  matched: boolean
  /** Human-readable reason if matched */
  reason?: string
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a value is a valid exclusion type
 */
export function isExclusionType(value: unknown): value is ExclusionType {
  return typeof value === 'string' && (EXCLUSION_TYPES as readonly string[]).includes(value)
}

/**
 * Type guard to validate params based on exclusion type
 */
function validateParams(type: ExclusionType, params: unknown): boolean {
  // IS_EMPTY and IS_NOT_EMPTY don't require params
  if (type === 'IS_EMPTY' || type === 'IS_NOT_EMPTY') {
    return params === undefined || params === null || (typeof params === 'object' && params !== null)
  }

  // CONTAINS and DOES_NOT_CONTAIN require text param
  if (type === 'CONTAINS' || type === 'DOES_NOT_CONTAIN') {
    if (!params || typeof params !== 'object') return false
    const p = params as Record<string, unknown>
    return (
      typeof p.text === 'string' &&
      p.text.length > 0 &&
      p.text.length <= MAX_EXCLUSION_TEXT_LENGTH &&
      (p.caseSensitive === undefined || typeof p.caseSensitive === 'boolean')
    )
  }

  return false
}

/**
 * Type guard to check if a value is a valid ExclusionConfig
 */
export function isExclusionConfig(value: unknown): value is ExclusionConfig {
  if (!value || typeof value !== 'object') return false

  const obj = value as Record<string, unknown>

  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    isExclusionType(obj.type) &&
    typeof obj.fieldId === 'string' &&
    obj.fieldId.length > 0 &&
    typeof obj.enabled === 'boolean' &&
    validateParams(obj.type as ExclusionType, obj.params)
  )
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validates and normalizes an array of exclusion configs
 * Returns only valid configs
 */
export function validateExclusions(exclusions: unknown): ExclusionConfig[] {
  if (!Array.isArray(exclusions)) {
    return []
  }

  return exclusions.filter(isExclusionConfig)
}

/**
 * Checks if any exclusions are configured for a workspace
 */
export function hasExclusionsConfigured(exclusions: unknown): boolean {
  const validated = validateExclusions(exclusions)
  return validated.length > 0
}

// ============================================================================
// EVALUATION ENGINE
// ============================================================================

/**
 * Evaluates an exclusion against field content
 * Returns matched=true if the candidate should be SKIPPED
 */
export function evaluateExclusion(exclusion: ExclusionConfig, fieldContent: string): ExclusionEvaluationResult {
  // Disabled exclusions never match
  if (!exclusion.enabled) {
    return { exclusionId: exclusion.id, matched: false }
  }

  switch (exclusion.type) {
    case 'IS_EMPTY':
      return evaluateIsEmpty(exclusion, fieldContent)
    case 'IS_NOT_EMPTY':
      return evaluateIsNotEmpty(exclusion, fieldContent)
    case 'CONTAINS':
      return evaluateContains(exclusion, fieldContent)
    case 'DOES_NOT_CONTAIN':
      return evaluateDoesNotContain(exclusion, fieldContent)
    default:
      return { exclusionId: exclusion.id, matched: false }
  }
}

function evaluateIsEmpty(exclusion: ExclusionConfig, content: string): ExclusionEvaluationResult {
  const isEmpty = !content || content.trim().length === 0
  return {
    exclusionId: exclusion.id,
    matched: isEmpty,
    reason: isEmpty ? 'Field is empty' : undefined,
  }
}

function evaluateIsNotEmpty(exclusion: ExclusionConfig, content: string): ExclusionEvaluationResult {
  const isNotEmpty = Boolean(content && content.trim().length > 0)
  return {
    exclusionId: exclusion.id,
    matched: isNotEmpty,
    reason: isNotEmpty ? 'Field is not empty' : undefined,
  }
}

function evaluateContains(exclusion: ExclusionConfig, content: string): ExclusionEvaluationResult {
  const params = exclusion.params as ContainsParams
  const searchText = params.text
  const caseSensitive = params.caseSensitive ?? DEFAULT_CASE_SENSITIVE

  const contentToSearch = caseSensitive ? content : content.toLowerCase()
  const textToFind = caseSensitive ? searchText : searchText.toLowerCase()

  const contains = contentToSearch.includes(textToFind)
  return {
    exclusionId: exclusion.id,
    matched: contains,
    reason: contains ? `Contains "${searchText}"` : undefined,
  }
}

function evaluateDoesNotContain(exclusion: ExclusionConfig, content: string): ExclusionEvaluationResult {
  const params = exclusion.params as DoesNotContainParams
  const searchText = params.text
  const caseSensitive = params.caseSensitive ?? DEFAULT_CASE_SENSITIVE

  const contentToSearch = caseSensitive ? content : content.toLowerCase()
  const textToFind = caseSensitive ? searchText : searchText.toLowerCase()

  const doesNotContain = !contentToSearch.includes(textToFind)
  return {
    exclusionId: exclusion.id,
    matched: doesNotContain,
    reason: doesNotContain ? `Does not contain "${searchText}"` : undefined,
  }
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Generates a unique ID for an exclusion
 */
export function generateExclusionId(type: ExclusionType, fieldId: string, index: number): string {
  return `${type.toLowerCase()}_${fieldId}_${index}`.replace(/[^a-z0-9_]/g, '_')
}

/**
 * Gets only enabled exclusions
 */
export function getActiveExclusions(exclusions: ExclusionConfig[]): ExclusionConfig[] {
  return exclusions.filter((e) => e.enabled)
}

/**
 * Gets exclusions for a specific field
 */
export function getExclusionsForField(exclusions: ExclusionConfig[], fieldId: string): ExclusionConfig[] {
  return exclusions.filter((e) => e.fieldId === fieldId)
}

/**
 * Evaluates all exclusions for a field and returns true if ANY matched
 * (meaning the candidate should be skipped)
 */
export function shouldExcludeCandidate(
  exclusions: ExclusionConfig[],
  fieldId: string,
  fieldContent: string
): { excluded: boolean; matchedExclusions: ExclusionEvaluationResult[] } {
  const fieldExclusions = getExclusionsForField(getActiveExclusions(exclusions), fieldId)

  if (fieldExclusions.length === 0) {
    return { excluded: false, matchedExclusions: [] }
  }

  const evaluations = fieldExclusions.map((exclusion) => evaluateExclusion(exclusion, fieldContent))

  const matchedExclusions = evaluations.filter((e) => e.matched)

  return {
    excluded: matchedExclusions.length > 0,
    matchedExclusions,
  }
}

/** Parameters for creating text-based exclusions */
export interface TextExclusionParams {
  text: string
  caseSensitive?: boolean
}

/**
 * Creates a new exclusion config
 */
export function createExclusion(
  type: ExclusionType,
  fieldId: string,
  existingExclusions: ExclusionConfig[],
  params?: TextExclusionParams
): ExclusionConfig {
  const id = generateExclusionId(type, fieldId, existingExclusions.length)

  const exclusion: ExclusionConfig = {
    id,
    type,
    fieldId,
    enabled: true,
  }

  // Add params for text-based exclusions
  if (type === 'CONTAINS' && params) {
    exclusion.params = {
      type: 'CONTAINS',
      text: params.text,
      caseSensitive: params.caseSensitive ?? DEFAULT_CASE_SENSITIVE,
    }
  } else if (type === 'DOES_NOT_CONTAIN' && params) {
    exclusion.params = {
      type: 'DOES_NOT_CONTAIN',
      text: params.text,
      caseSensitive: params.caseSensitive ?? DEFAULT_CASE_SENSITIVE,
    }
  }

  return exclusion
}

/**
 * Adds an exclusion to the configuration
 */
export function addExclusion(exclusion: ExclusionConfig, existingExclusions: ExclusionConfig[]): ExclusionConfig[] {
  return [...existingExclusions, exclusion]
}

/**
 * Removes an exclusion from the configuration
 */
export function removeExclusion(exclusionId: string, existingExclusions: ExclusionConfig[]): ExclusionConfig[] {
  return existingExclusions.filter((e) => e.id !== exclusionId)
}

/**
 * Toggles an exclusion's enabled state
 */
export function toggleExclusion(exclusionId: string, existingExclusions: ExclusionConfig[]): ExclusionConfig[] {
  return existingExclusions.map((e) => (e.id === exclusionId ? { ...e, enabled: !e.enabled } : e))
}

/**
 * Gets a human-readable description of an exclusion
 */
export function getExclusionDescription(exclusion: ExclusionConfig, fieldLabel: string): string {
  switch (exclusion.type) {
    case 'IS_EMPTY':
      return `Exclude when "${fieldLabel}" is empty`
    case 'IS_NOT_EMPTY':
      return `Exclude when "${fieldLabel}" has content`
    case 'CONTAINS': {
      const params = exclusion.params as ContainsParams
      const modifier = params.caseSensitive ? ' (case-sensitive)' : ''
      return `Exclude when "${fieldLabel}" contains "${params.text}"${modifier}`
    }
    case 'DOES_NOT_CONTAIN': {
      const params = exclusion.params as DoesNotContainParams
      const modifier = params.caseSensitive ? ' (case-sensitive)' : ''
      return `Exclude when "${fieldLabel}" doesn't contain "${params.text}"${modifier}`
    }
    default:
      return 'Unknown exclusion'
  }
}

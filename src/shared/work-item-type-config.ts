/**
 * Work Item Type Configuration Module
 *
 * Provides types, validation, and utilities for workspace-configurable
 * work item type filtering. Users can select which Azure DevOps work item
 * types to include during sync (e.g., User Story, Bug, Task, Feature).
 *
 * Work item type rules allow filtering work items by type name.
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/** Default work item type (for backwards compatibility) */
export const DEFAULT_WORK_ITEM_TYPE = 'User Story'

/** Common Azure DevOps work item types */
export const COMMON_WORK_ITEM_TYPES = [
  'User Story',
  'Bug',
  'Task',
  'Feature',
  'Epic',
  'Product Backlog Item',
  'Issue',
  'Impediment',
] as const

/** Minimum characters required to show search results */
export const MIN_SEARCH_CHARS = 2

/** Maximum search results to display */
export const MAX_SEARCH_RESULTS = 15

// ============================================================================
// TYPES
// ============================================================================

/**
 * Work item type information from Azure DevOps API
 */
export interface WorkItemTypeInfo {
  /** Display name (e.g., "User Story") */
  name: string
  /** Reference name (e.g., "Microsoft.VSTS.WorkItemTypes.UserStory") */
  referenceName: string
  /** Description of the work item type */
  description?: string
  /** Icon information */
  icon?: {
    id: string
    url: string
  }
  /** Color associated with this type */
  color?: string
}

/**
 * Configuration for a single work item type rule
 */
export interface WorkItemTypeRule {
  /** Unique identifier for this rule */
  id: string
  /** The work item type name to match (e.g., "User Story") */
  name: string
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a value is a valid WorkItemTypeRule
 */
export function isWorkItemTypeRule(value: unknown): value is WorkItemTypeRule {
  if (!value || typeof value !== 'object') return false

  const obj = value as Record<string, unknown>

  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.name === 'string' &&
    obj.name.trim().length > 0
  )
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validates and normalizes an array of work item type rules
 * Returns only valid rules
 */
export function validateWorkItemTypeRules(rules: unknown): WorkItemTypeRule[] {
  if (!Array.isArray(rules)) {
    return []
  }

  return rules.filter(isWorkItemTypeRule)
}

/**
 * Checks if any work item type rules are configured
 */
export function hasWorkItemTypesConfigured(rules: unknown): boolean {
  const validated = validateWorkItemTypeRules(rules)
  return validated.length > 0
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Generates a unique ID for a work item type rule
 */
export function generateWorkItemTypeRuleId(name: string, index: number): string {
  const sanitizedName = name.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 20)
  return `wit_${sanitizedName}_${index}_${Date.now()}`
}

/**
 * Creates a new work item type rule
 */
export function createWorkItemTypeRule(
  name: string,
  existingRules: WorkItemTypeRule[]
): WorkItemTypeRule {
  return {
    id: generateWorkItemTypeRuleId(name, existingRules.length),
    name: name.trim(),
  }
}

/**
 * Adds a work item type rule to the configuration
 */
export function addWorkItemTypeRule(
  rule: WorkItemTypeRule,
  existingRules: WorkItemTypeRule[]
): WorkItemTypeRule[] {
  return [...existingRules, rule]
}

/**
 * Removes a work item type rule from the configuration
 */
export function removeWorkItemTypeRule(
  ruleId: string,
  existingRules: WorkItemTypeRule[]
): WorkItemTypeRule[] {
  return existingRules.filter((r) => r.id !== ruleId)
}

/**
 * Checks if a work item type already exists in the rules (duplicate check)
 */
export function hasTypeInRules(name: string, rules: WorkItemTypeRule[]): boolean {
  const normalizedName = name.trim().toLowerCase()
  return rules.some((r) => r.name.trim().toLowerCase() === normalizedName)
}

/**
 * Gets the list of type names from rules (for WIQL query)
 */
export function getTypeNamesFromRules(rules: WorkItemTypeRule[]): string[] {
  return rules.map((r) => r.name.trim())
}

/**
 * Builds a default rule set with User Story
 */
export function getDefaultWorkItemTypeRules(): WorkItemTypeRule[] {
  return [
    {
      id: 'default_user_story',
      name: DEFAULT_WORK_ITEM_TYPE,
    },
  ]
}

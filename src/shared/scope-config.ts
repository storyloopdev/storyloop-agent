/**
 * Scope (Area Path) Configuration Module
 *
 * Provides types, validation, and utilities for workspace-configurable
 * scope filtering by Azure DevOps Area Path.
 *
 * Scope rules allow filtering work items by area path with two operators:
 * - EQUALS: Exact match only
 * - UNDER: Hierarchical match (includes all child paths)
 */

// ============================================================================
// CONSTANTS
// ============================================================================

/** Minimum characters required to trigger area path search */
export const MIN_SEARCH_CHARS = 2

/** Maximum search results to return */
export const MAX_SEARCH_RESULTS = 15

/** Debounce delay for search input (ms) */
export const SEARCH_DEBOUNCE_MS = 300

/** Maximum depth to fetch from ADO Classifications API */
export const MAX_TREE_DEPTH = 10

/** Allowed scope operators */
export const SCOPE_OPERATORS = ['EQUALS', 'UNDER'] as const

export type ScopeOperator = (typeof SCOPE_OPERATORS)[number]

/** Default operator for new scope rules */
export const DEFAULT_SCOPE_OPERATOR: ScopeOperator = 'UNDER'

// ============================================================================
// TYPES
// ============================================================================

/**
 * Area path node from Azure DevOps Classifications API
 */
export interface AreaPathNode {
  /** ADO internal ID */
  id: number
  /** Name of this node (last segment) */
  name: string
  /** Full path including all ancestors (e.g., "Project\\Team\\SubTeam") */
  path: string
  /** Whether this node has child nodes */
  hasChildren: boolean
  /** Child nodes (if fetched) */
  children?: AreaPathNode[]
}

/**
 * Flattened area path for search results
 */
export interface AreaPathSearchResult {
  /** Full area path (e.g., "Project\\Team\\SubTeam") */
  path: string
  /** Display name (last segment, e.g., "SubTeam") */
  name: string
  /** Nesting depth (0 = root) */
  depth: number
}

/**
 * Configuration for a single scope rule
 */
export interface ScopeRule {
  /** Unique identifier for this rule */
  id: string
  /** The area path to match */
  path: string
  /** How to match the path */
  operator: ScopeOperator
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if a value is a valid scope operator
 */
export function isScopeOperator(value: unknown): value is ScopeOperator {
  return typeof value === 'string' && (SCOPE_OPERATORS as readonly string[]).includes(value)
}

/**
 * Type guard to check if a value is a valid ScopeRule
 */
export function isScopeRule(value: unknown): value is ScopeRule {
  if (!value || typeof value !== 'object') return false

  const obj = value as Record<string, unknown>

  return (
    typeof obj.id === 'string' &&
    obj.id.length > 0 &&
    typeof obj.path === 'string' &&
    obj.path.trim().length > 0 &&
    isScopeOperator(obj.operator)
  )
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validates a scope path value
 * Returns the trimmed path or null if invalid
 */
export function validateScopePath(path: unknown): string | null {
  if (typeof path !== 'string') return null
  const trimmed = path.trim()
  if (trimmed === '') return null
  return trimmed
}

/**
 * Validates and normalizes an array of scope rules
 * Returns only valid rules
 */
export function validateScopeRules(rules: unknown): ScopeRule[] {
  if (!Array.isArray(rules)) {
    return []
  }

  return rules.filter(isScopeRule)
}

/**
 * Checks if any scope rules are configured
 */
export function hasScopeConfigured(rules: unknown): boolean {
  const validated = validateScopeRules(rules)
  return validated.length > 0
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Gets the display name (last segment) from a full path
 * Uses cleaned path to exclude "Area" classification node
 * e.g., "\\Project\\Area\\Team\\SubTeam" -> "SubTeam"
 * e.g., "\\Project\\Area" -> "Project" (not "Area")
 */
export function getPathDisplayName(path: string): string {
  const cleaned = cleanAreaPath(path)
  const segments = cleaned.split('\\')
  return segments[segments.length - 1] || cleaned
}

/**
 * Gets the parent path from a full path
 * Uses cleaned path (excludes project name and "Area")
 * Uses DevOps style separator (/) without spaces
 * e.g., "\\Project\\Area\\Team\\SubTeam" -> "Team"
 * Returns null for root-level paths
 */
export function getParentPath(path: string): string | null {
  const cleaned = cleanAreaPath(path)
  const segments = cleaned.split('\\')
  if (segments.length <= 1) return null
  return segments.slice(0, -1).join('/')
}

/**
 * Gets the depth (nesting level) of a path
 * e.g., "Project" -> 0, "Project\\Team" -> 1, "Project\\Team\\SubTeam" -> 2
 */
export function getPathDepth(path: string): number {
  return path.split('\\').length - 1
}

/**
 * Cleans a path by removing leading/trailing backslashes, the "Area" classification node,
 * and the project name (first segment) since it's redundant context.
 * e.g., "\\Project\\Area\\Team\\SubTeam" -> "Team\\SubTeam"
 * e.g., "\\Project\\Area\\Team" -> "Team"
 * e.g., "\\Project\\Area" -> "Project" (keep project if nothing else)
 */
export function cleanAreaPath(path: string): string {
  const segments = path
    .replace(/^\\+/, '') // Remove leading backslashes
    .replace(/\\+$/, '') // Remove trailing backslashes
    .split('\\')
    .filter((segment) => segment !== 'Area') // Remove "Area" classification node

  // Remove first segment (project name) if there are more segments
  if (segments.length > 1) {
    return segments.slice(1).join('\\')
  }
  return segments.join('\\')
}

/**
 * Formats a path for display with visual hierarchy
 * Uses cleaned path (excludes project name and "Area")
 * Uses DevOps style separator (/) without spaces
 * e.g., "\\Project\\Area\\Team\\SubTeam" -> "Team/SubTeam"
 */
export function formatPathForDisplay(path: string): string {
  return cleanAreaPath(path).split('\\').join('/')
}

/**
 * Gets the display label for an operator
 */
export function getOperatorLabel(operator: ScopeOperator): string {
  switch (operator) {
    case 'EQUALS':
      return 'equals'
    case 'UNDER':
      return 'under'
    default:
      return operator
  }
}

/**
 * Gets a short description for an operator (for inline display)
 */
export function getOperatorDescription(operator: ScopeOperator): string {
  switch (operator) {
    case 'EQUALS':
      return 'Exact match only'
    case 'UNDER':
      return 'Includes all children'
    default:
      return ''
  }
}

/**
 * Generates a unique ID for a scope rule
 */
export function generateScopeRuleId(path: string, index: number): string {
  const sanitizedPath = path.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 20)
  return `scope_${sanitizedPath}_${index}_${Date.now()}`
}

/**
 * Creates a new scope rule
 */
export function createScopeRule(
  path: string,
  operator: ScopeOperator,
  existingRules: ScopeRule[]
): ScopeRule {
  return {
    id: generateScopeRuleId(path, existingRules.length),
    path: path.trim(),
    operator,
  }
}

/**
 * Adds a scope rule to the configuration
 */
export function addScopeRule(rule: ScopeRule, existingRules: ScopeRule[]): ScopeRule[] {
  return [...existingRules, rule]
}

/**
 * Removes a scope rule from the configuration
 */
export function removeScopeRule(ruleId: string, existingRules: ScopeRule[]): ScopeRule[] {
  return existingRules.filter((r) => r.id !== ruleId)
}

/**
 * Checks if a path already exists in the rules (duplicate check)
 */
export function hasPathInRules(path: string, rules: ScopeRule[]): boolean {
  const normalizedPath = path.trim().toLowerCase()
  return rules.some((r) => r.path.trim().toLowerCase() === normalizedPath)
}

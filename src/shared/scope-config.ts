/**
 * Scope (Area Path) Configuration Module
 *
 * Provides types, validation, and utilities for workspace-configurable
 * scope filtering by Azure DevOps Area Path.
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
 * Scope configuration stored in workspace
 */
export interface ScopeConfig {
  /** The selected area path */
  path: string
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
 * Checks if scope is configured
 */
export function hasScopeConfigured(path: string | null | undefined): boolean {
  return typeof path === 'string' && path.trim().length > 0
}

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Gets the display name (last segment) from a full path
 * e.g., "Project\\Team\\SubTeam" -> "SubTeam"
 */
export function getPathDisplayName(path: string): string {
  const segments = path.split('\\')
  return segments[segments.length - 1] || path
}

/**
 * Gets the parent path from a full path
 * e.g., "Project\\Team\\SubTeam" -> "Project\\Team"
 * Returns null for root-level paths
 */
export function getParentPath(path: string): string | null {
  const segments = path.split('\\')
  if (segments.length <= 1) return null
  return segments.slice(0, -1).join('\\')
}

/**
 * Gets the depth (nesting level) of a path
 * e.g., "Project" -> 0, "Project\\Team" -> 1, "Project\\Team\\SubTeam" -> 2
 */
export function getPathDepth(path: string): number {
  return path.split('\\').length - 1
}

/**
 * Formats a path for display with visual hierarchy
 * e.g., "Project\\Team\\SubTeam" -> "Project / Team / SubTeam"
 */
export function formatPathForDisplay(path: string): string {
  return path.split('\\').join(' / ')
}

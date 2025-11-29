/**
 * Azure DevOps Classifications API
 *
 * Provides area path discovery functionality for scope configuration.
 * Queries the Azure DevOps Classifications API to get the area path tree.
 */

import type { ADOConfig } from '../ado-client'
import {
  MAX_SEARCH_RESULTS,
  MAX_TREE_DEPTH,
  getPathDepth,
  type AreaPathNode,
  type AreaPathSearchResult,
} from '../scope-config'

// ============================================================================
// TYPES
// ============================================================================

interface ClassificationNodeRaw {
  id: number
  identifier: string
  name: string
  structureType: 'area' | 'iteration'
  hasChildren: boolean
  path: string
  children?: ClassificationNodeRaw[]
}

interface ClassificationNodesResponse {
  id: number
  identifier: string
  name: string
  structureType: 'area' | 'iteration'
  hasChildren: boolean
  path: string
  children?: ClassificationNodeRaw[]
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Fetches the area path tree from Azure DevOps
 *
 * API: GET https://dev.azure.com/{org}/{project}/_apis/wit/classificationnodes/Areas?$depth={depth}&api-version=7.1
 *
 * @param config - ADO configuration with organization, project, and PAT token
 * @returns Flattened array of all area path nodes
 */
export async function fetchAreaPaths(config: ADOConfig): Promise<AreaPathNode[]> {
  const { organization, project, patToken } = config
  const auth = Buffer.from(`:${patToken}`).toString('base64')

  try {
    const response = await fetch(
      `https://dev.azure.com/${organization}/${project}/_apis/wit/classificationnodes/Areas?$depth=${MAX_TREE_DEPTH}&api-version=7.1`,
      {
        method: 'GET',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-TFS-FedAuthRedirect': 'Suppress',
        },
      }
    )

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('Invalid PAT token or insufficient permissions to access area paths')
      }
      if (response.status === 404) {
        throw new Error('Project not found in Azure DevOps')
      }
      throw new Error(`Failed to fetch area paths: ${response.statusText}`)
    }

    const result: ClassificationNodesResponse = await response.json()

    // Flatten the tree into an array
    return flattenAreaTree(result)
  } catch (error) {
    console.error('Error fetching area paths from Azure DevOps:', error)
    throw error
  }
}

/**
 * Flattens the hierarchical area tree into a flat array
 */
function flattenAreaTree(node: ClassificationNodesResponse | ClassificationNodeRaw): AreaPathNode[] {
  const nodes: AreaPathNode[] = []

  // Add current node
  nodes.push({
    id: node.id,
    name: node.name,
    path: node.path,
    hasChildren: node.hasChildren,
  })

  // Recursively add children
  if (node.children && node.children.length > 0) {
    for (const child of node.children) {
      nodes.push(...flattenAreaTree(child))
    }
  }

  return nodes
}

/**
 * Calculates relevance score for search result ranking
 */
function calculateRelevanceScore(node: AreaPathNode, query: string): number {
  const lowerName = node.name.toLowerCase()
  const lowerPath = node.path.toLowerCase()
  const lowerQuery = query.toLowerCase()

  let score = 0

  // Exact name match (highest priority)
  if (lowerName === lowerQuery) {
    score += 100
  }
  // Name starts with query
  else if (lowerName.startsWith(lowerQuery)) {
    score += 80
  }
  // Name contains query
  else if (lowerName.includes(lowerQuery)) {
    score += 60
  }

  // Path contains query (lower priority)
  if (lowerPath.includes(lowerQuery)) {
    score += 20
  }

  // Prefer shallower paths (root-level paths are often more useful)
  score -= getPathDepth(node.path) * 2

  return score
}

/**
 * Searches area paths with filtering and relevance scoring
 *
 * @param config - ADO configuration
 * @param query - Search query (minimum 2 characters recommended)
 * @returns Filtered and sorted search results
 */
export async function searchAreaPaths(
  config: ADOConfig,
  query: string
): Promise<AreaPathSearchResult[]> {
  const allNodes = await fetchAreaPaths(config)

  const normalizedQuery = query.toLowerCase().trim()

  // Filter nodes that match the query
  const matchingNodes = allNodes.filter((node) => {
    const matchesName = node.name.toLowerCase().includes(normalizedQuery)
    const matchesPath = node.path.toLowerCase().includes(normalizedQuery)
    return matchesName || matchesPath
  })

  // Map to search results with relevance scores
  const results: (AreaPathSearchResult & { score: number })[] = matchingNodes.map((node) => ({
    path: node.path,
    name: node.name,
    depth: getPathDepth(node.path),
    score: calculateRelevanceScore(node, normalizedQuery),
  }))

  // Sort by relevance score
  results.sort((a, b) => b.score - a.score)

  // Return limited results without score
  return results.slice(0, MAX_SEARCH_RESULTS).map((r) => ({
    path: r.path,
    name: r.name,
    depth: r.depth,
  }))
}

/**
 * Fetches all area paths from Azure DevOps (no filtering)
 * Useful for displaying the complete tree
 *
 * @param config - ADO configuration
 * @returns Array of all area paths sorted by path
 */
export async function fetchAllAreaPaths(config: ADOConfig): Promise<AreaPathSearchResult[]> {
  const allNodes = await fetchAreaPaths(config)

  return allNodes
    .map((node) => ({
      path: node.path,
      name: node.name,
      depth: getPathDepth(node.path),
    }))
    .sort((a, b) => a.path.localeCompare(b.path))
}

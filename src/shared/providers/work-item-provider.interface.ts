/**
 * Provider-agnostic work item interface.
 *
 * This interface defines the contract for work item providers (Azure DevOps, Jira, GitHub, etc.)
 * to enable future multi-provider support. Currently only Azure DevOps is implemented, but the
 * architecture is designed for extension.
 *
 * @see src/shared/ado-client.ts - Current ADO implementation (to be extracted when needed)
 */

export type ProviderType = 'azure_devops' | 'jira' | 'github' | 'linear'

/**
 * Options for fetching work items from a provider.
 */
export interface FetchOptions {
  /** Maximum number of work items to fetch */
  limit?: number
  /** Filter by work item types (e.g., 'User Story', 'Bug', 'Task') */
  types?: string[]
  /** Filter by area paths (provider-specific) */
  areaPaths?: string[]
  /** Only fetch items modified after this date */
  modifiedSince?: Date
  /** Additional provider-specific options */
  providerOptions?: Record<string, unknown>
}

/**
 * Normalized work item representation across all providers.
 */
export interface WorkItem {
  /** Unique identifier within the provider */
  id: string
  /** Which provider this work item came from */
  provider: ProviderType
  /** Work item title */
  title: string
  /** Work item type (e.g., 'User Story', 'Issue', 'Task') */
  type: string
  /** Current state/status (e.g., 'Active', 'In Progress', 'Done') */
  state: string
  /** All field values from the provider */
  fields: Record<string, unknown>
  /** URL to view the work item in the provider's UI */
  url?: string
  /** When the work item was last modified */
  modifiedAt?: Date
}

/**
 * Field metadata from a provider.
 */
export interface ProviderField {
  /** Field identifier (provider-specific reference name) */
  id: string
  /** Human-readable field name */
  name: string
  /** Field data type */
  type: 'string' | 'html' | 'plainText' | 'identity' | 'dateTime' | 'integer' | 'double' | 'boolean'
  /** Whether this field is required */
  required?: boolean
  /** Whether this field can be used for filtering/exclusions */
  filterable?: boolean
}

/**
 * Result of testing a connection to a provider.
 */
export interface ConnectionTestResult {
  /** Whether the connection was successful */
  success: boolean
  /** Error message if connection failed */
  error?: string
  /** Additional details about the connection */
  details?: {
    /** Provider version or API version */
    version?: string
    /** Organization/project/repository name */
    scope?: string
  }
}

/**
 * Interface for work item providers.
 *
 * Implementations should handle authentication and API communication
 * for their respective platforms.
 *
 * @example
 * ```typescript
 * // Future usage pattern
 * const provider = await ProviderFactory.create('azure_devops', config)
 * const items = await provider.fetchWorkItems({ limit: 100 })
 * ```
 */
export interface IWorkItemProvider {
  /**
   * Get the provider type identifier.
   */
  getName(): ProviderType

  /**
   * Test the connection to the provider.
   * Used during setup to validate credentials.
   */
  testConnection(): Promise<ConnectionTestResult>

  /**
   * Fetch work items from the provider.
   * @param options - Filtering and pagination options
   */
  fetchWorkItems(options: FetchOptions): Promise<WorkItem[]>

  /**
   * Get available fields that can be synced from this provider.
   * Used to populate field selection UI during setup.
   */
  getAvailableFields(): Promise<ProviderField[]>
}

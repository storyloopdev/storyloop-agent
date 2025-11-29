/**
 * Service Health Service
 *
 * Orchestrates circuit breaker pattern for external service integrations.
 * Handles the distinction between permanent and transient errors:
 * - Permanent errors (401, 403, 404) → auto-disable worker with reason
 * - Transient errors (429, 5xx, network) → count toward circuit threshold
 *
 * Based on industry patterns:
 * - Resilience4j circuit breaker states
 * - Polly transient error handling
 * - AWS exponential backoff with jitter
 */

import {
  canExecuteService,
  recordServiceSuccess,
  recordServiceFailure,
  recordPermanentError,
  resetServiceHealth,
  getAllServiceHealth,
  type ServiceHealthRow,
} from '@/lib/db/queries/service-health'
import {
  classifyError,
  isPermanentError,
  type ClassifiedError,
  type ServiceType,
  type HealthState,
  WORKER_DEPENDENCIES,
  type WorkerType,
} from '@shared/resilience'
import { getAdoConfiguration, getSuggestionConfiguration } from '@/lib/db/queries/settings'

/**
 * Result of checking if a service call is allowed
 */
export interface ServiceCheckResult {
  /** Whether the request can proceed */
  allowed: boolean
  /** Current health state of the service */
  state: HealthState
  /** Reason if blocked (user-friendly) */
  reason?: string
}

/**
 * Result of recording a service call outcome
 */
export interface ServiceOutcome {
  /** Whether a worker was auto-disabled due to permanent error */
  workerDisabled?: boolean
  /** Which workers were disabled */
  disabledWorkers?: WorkerType[]
  /** Reason for disabling (if applicable) */
  disableReason?: string
  /** Whether circuit breaker opened due to transient errors */
  circuitOpened?: boolean
  /** Current health state after recording */
  state: HealthState
}

/**
 * Service health summary for a workspace
 */
export interface WorkspaceServiceHealth {
  azure_devops: ServiceHealthSummary
  azure_openai: ServiceHealthSummary
}

export interface ServiceHealthSummary {
  configured: boolean
  state: HealthState
  consecutiveFailures: number
  lastFailureAt: string | null
  lastFailureError: string | null
  lastSuccessAt: string | null
  circuitOpenedAt: string | null
}

/**
 * Service Health Service class
 *
 * Provides circuit breaker functionality for external services.
 */
export class ServiceHealthService {
  /**
   * Check if a service call is allowed (circuit breaker check)
   *
   * @param workspaceId - Workspace making the request
   * @param service - Service being called
   * @returns Whether request is allowed, with reason if blocked
   */
  async canExecute(workspaceId: string, service: ServiceType): Promise<ServiceCheckResult> {
    return canExecuteService(workspaceId, service)
  }

  /**
   * Record a successful service call
   *
   * Resets consecutive failures and closes circuit if in half-open state.
   *
   * @param workspaceId - Workspace that made the request
   * @param service - Service that was called
   */
  async recordSuccess(workspaceId: string, service: ServiceType): Promise<ServiceOutcome> {
    const record = await recordServiceSuccess(workspaceId, service)
    return { state: record.state }
  }

  /**
   * Record a failed service call
   *
   * Handles error classification and appropriate action:
   * - Permanent errors → return workerDisabled flag (caller should disable worker)
   * - Transient errors → increment failure count, may open circuit
   *
   * @param workspaceId - Workspace that made the request
   * @param service - Service that was called
   * @param error - The caught error or classified error
   * @param httpStatus - Optional HTTP status if known
   * @returns Outcome indicating if workers should be disabled or circuit opened
   */
  async recordFailure(
    workspaceId: string,
    service: ServiceType,
    error: unknown,
    httpStatus?: number
  ): Promise<ServiceOutcome> {
    // Classify the error
    const classified = classifyError(error, httpStatus)

    // Handle permanent errors - signal that workers should be disabled
    if (isPermanentError(classified)) {
      // Record for visibility (doesn't affect circuit state)
      const record = await recordPermanentError(
        workspaceId,
        service,
        classified.code,
        classified.message
      )

      // Find which workers depend on this service
      const affectedWorkers = this.getWorkersForService(service)
      const disableReason = this.formatDisableReason(service, classified)

      return {
        workerDisabled: true,
        disabledWorkers: affectedWorkers,
        disableReason,
        state: record.state, // Return actual state from DB
      }
    }

    // Handle transient errors - record failure and check circuit
    const { record, circuitOpened } = await recordServiceFailure(
      workspaceId,
      service,
      classified.code,
      classified.message
    )

    return {
      circuitOpened,
      state: record.state,
    }
  }

  /**
   * Reset circuit breaker for a service (manual admin action)
   *
   * @param workspaceId - Workspace
   * @param service - Service to reset
   */
  async resetCircuit(workspaceId: string, service: ServiceType): Promise<void> {
    await resetServiceHealth(workspaceId, service)
  }

  /**
   * Get comprehensive health status for a workspace
   *
   * @param workspaceId - Workspace to check
   * @returns Health summary for all services
   */
  async getWorkspaceHealth(workspaceId: string): Promise<WorkspaceServiceHealth> {
    const [healthRecords, adoConfig, openaiConfig] = await Promise.all([
      getAllServiceHealth(workspaceId),
      getAdoConfiguration(workspaceId),
      getSuggestionConfiguration(workspaceId),
    ])

    return {
      azure_devops: this.buildHealthSummary(
        healthRecords.azure_devops,
        !!adoConfig?.organization && !!adoConfig?.project && !!adoConfig?.patToken
      ),
      azure_openai: this.buildHealthSummary(
        healthRecords.azure_openai,
        !!openaiConfig?.endpoint && !!openaiConfig?.deployment && !!openaiConfig?.apiKey
      ),
    }
  }

  /**
   * Check if a worker can be enabled based on service dependencies
   *
   * @param workspaceId - Workspace
   * @param workerType - Worker to check
   * @returns Whether worker can be enabled, with reason if not
   */
  async canEnableWorker(
    workspaceId: string,
    workerType: WorkerType
  ): Promise<{
    canEnable: boolean
    reason?: string
    missingServices?: ServiceType[]
  }> {
    const dependencies = WORKER_DEPENDENCIES[workerType]

    // Workers with no dependencies can always be enabled
    if (dependencies.length === 0) {
      return { canEnable: true }
    }

    const health = await this.getWorkspaceHealth(workspaceId)
    const missingServices: ServiceType[] = []

    for (const service of dependencies) {
      const serviceHealth = health[service]
      if (!serviceHealth.configured) {
        missingServices.push(service)
      }
    }

    if (missingServices.length > 0) {
      const serviceNames = missingServices.map(s => this.formatServiceName(s)).join(', ')
      return {
        canEnable: false,
        reason: `${serviceNames} must be configured before enabling this worker.`,
        missingServices,
      }
    }

    return { canEnable: true }
  }

  /**
   * Get workers that depend on a service
   */
  private getWorkersForService(service: ServiceType): WorkerType[] {
    const workers: WorkerType[] = []
    for (const [worker, deps] of Object.entries(WORKER_DEPENDENCIES)) {
      if (deps.includes(service)) {
        workers.push(worker as WorkerType)
      }
    }
    return workers
  }

  /**
   * Format a user-friendly disable reason
   */
  private formatDisableReason(service: ServiceType, error: ClassifiedError): string {
    const serviceName = this.formatServiceName(service)

    switch (error.code) {
      case '401':
        return `${serviceName} credentials are expired or invalid. Please update your configuration.`
      case '403':
        return `${serviceName} access denied. Please check your permissions.`
      case '404':
        return `${serviceName} resource not found. Please verify your configuration.`
      default:
        return `${serviceName} returned error: ${error.message}`
    }
  }

  /**
   * Format service type for display
   */
  private formatServiceName(service: ServiceType): string {
    switch (service) {
      case 'azure_devops':
        return 'Azure DevOps'
      case 'azure_openai':
        return 'Azure OpenAI'
      default:
        return service
    }
  }

  /**
   * Build health summary from database record
   */
  private buildHealthSummary(
    record: ServiceHealthRow | null,
    configured: boolean
  ): ServiceHealthSummary {
    if (!record) {
      return {
        configured,
        state: 'healthy',
        consecutiveFailures: 0,
        lastFailureAt: null,
        lastFailureError: null,
        lastSuccessAt: null,
        circuitOpenedAt: null,
      }
    }

    return {
      configured,
      state: record.state,
      consecutiveFailures: record.consecutive_failures,
      lastFailureAt: record.last_failure_at,
      lastFailureError: record.last_failure_error,
      lastSuccessAt: record.last_success_at,
      circuitOpenedAt: record.circuit_opened_at,
    }
  }
}

// Export singleton instance for convenience
export const serviceHealthService = new ServiceHealthService()

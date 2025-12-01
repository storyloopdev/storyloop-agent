// Note: service_health table is not in Supabase-generated database.types.ts
// Types are defined locally. Use `.returns<T>()` for proper typing.

import { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/db/supabase'
import type { ServiceType, HealthState } from '@shared/resilience'
import { CIRCUIT_DEFAULTS } from '@shared/resilience'

/**
 * Service health record from database
 */
export interface ServiceHealthRow {
  workspace_id: string
  service_type: ServiceType
  state: HealthState
  consecutive_failures: number
  last_failure_at: string | null
  last_failure_code: string | null
  last_failure_error: string | null
  last_success_at: string | null
  circuit_opened_at: string | null
  updated_at: string
}

/**
 * Get service health for a specific service
 */
export async function getServiceHealth(
  workspaceId: string,
  serviceType: ServiceType
): Promise<ServiceHealthRow | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('service_type', serviceType)
    .returns<ServiceHealthRow>()
    .single()

  if (error) {
    // No record is not an error - means healthy (never had issues)
    if (error.code === 'PGRST116') {
      return null
    }
    throw new Error(`Failed to get service health: ${error.message}`)
  }

  return data
}

/**
 * Get health for all services in a workspace
 */
export async function getAllServiceHealth(
  workspaceId: string
): Promise<Record<ServiceType, ServiceHealthRow | null>> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .select('*')
    .eq('workspace_id', workspaceId)
    .returns<ServiceHealthRow[]>()

  if (error) {
    throw new Error(`Failed to get all service health: ${error.message}`)
  }

  // Build lookup map
  const result: Record<ServiceType, ServiceHealthRow | null> = {
    azure_devops: null,
    azure_openai: null,
  }

  for (const row of data || []) {
    result[row.service_type] = row
  }

  return result
}

/**
 * Record a successful service call
 * Resets consecutive failures and may transition state to healthy
 */
export async function recordServiceSuccess(
  workspaceId: string,
  serviceType: ServiceType
): Promise<ServiceHealthRow> {
  const supabase = await createServerSupabaseClient()
  const now = new Date().toISOString()

  // Get current state to determine if we need state transition
  const current = await getServiceHealth(workspaceId, serviceType)

  let newState: HealthState = 'healthy'
  let circuitOpenedAt: string | null = null

  if (current?.state === 'degraded') {
    // In half-open state, success moves toward healthy
    // For simplicity, single success closes circuit (can enhance later)
    newState = 'healthy'
    circuitOpenedAt = null
  } else if (current?.state === 'unavailable') {
    // Shouldn't happen (requests blocked), but handle gracefully
    newState = 'healthy'
    circuitOpenedAt = null
  }

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .upsert(
      {
        workspace_id: workspaceId,
        service_type: serviceType,
        state: newState,
        consecutive_failures: 0,
        last_success_at: now,
        circuit_opened_at: circuitOpenedAt,
        updated_at: now,
      },
      {
        onConflict: 'workspace_id,service_type',
        ignoreDuplicates: false,
      }
    )
    .select()
    .returns<ServiceHealthRow[]>()
    .single()

  if (error) {
    throw new Error(`Failed to record service success: ${error.message}`)
  }

  return data as ServiceHealthRow
}

/**
 * Record a failed service call
 * Increments consecutive failures and may transition state
 *
 * @returns Object indicating if circuit opened or if this was already the case
 */
export async function recordServiceFailure(
  workspaceId: string,
  serviceType: ServiceType,
  errorCode: string,
  errorMessage: string
): Promise<{
  record: ServiceHealthRow
  circuitOpened: boolean
  previousState: HealthState
}> {
  const supabase = await createServerSupabaseClient()
  const now = new Date().toISOString()

  // Get current state for transition logic
  const current = await getServiceHealth(workspaceId, serviceType)
  const currentFailures = current?.consecutive_failures ?? 0
  const currentState = current?.state ?? 'healthy'
  const newFailures = currentFailures + 1

  // Determine new state based on failure count and current state
  let newState: HealthState = currentState
  let circuitOpenedAt = current?.circuit_opened_at ?? null
  let circuitOpened = false

  if (currentState === 'healthy') {
    // Check if we should open circuit
    if (newFailures >= CIRCUIT_DEFAULTS.FAILURE_THRESHOLD) {
      newState = 'unavailable'
      circuitOpenedAt = now
      circuitOpened = true
    }
  } else if (currentState === 'degraded') {
    // Any failure in half-open state reopens circuit
    newState = 'unavailable'
    circuitOpenedAt = now
    circuitOpened = true
  }
  // If already unavailable, stay unavailable

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .upsert(
      {
        workspace_id: workspaceId,
        service_type: serviceType,
        state: newState,
        consecutive_failures: newFailures,
        last_failure_at: now,
        last_failure_code: errorCode,
        last_failure_error: errorMessage,
        circuit_opened_at: circuitOpenedAt,
        updated_at: now,
      },
      {
        onConflict: 'workspace_id,service_type',
        ignoreDuplicates: false,
      }
    )
    .select()
    .returns<ServiceHealthRow[]>()
    .single()

  if (error) {
    throw new Error(`Failed to record service failure: ${error.message}`)
  }

  return {
    record: data as ServiceHealthRow,
    circuitOpened,
    previousState: currentState,
  }
}

/**
 * Record a permanent error (auth, permission, not found)
 * Does NOT affect circuit state - permanent errors require configuration fix.
 * Records for visibility and audit purposes only.
 */
export async function recordPermanentError(
  workspaceId: string,
  serviceType: ServiceType,
  errorCode: string,
  errorMessage: string
): Promise<ServiceHealthRow> {
  const supabase = await createServerSupabaseClient()
  const now = new Date().toISOString()

  // Get current state - we preserve it since permanent errors don't affect circuit
  const current = await getServiceHealth(workspaceId, serviceType)

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .upsert(
      {
        workspace_id: workspaceId,
        service_type: serviceType,
        // Preserve circuit state (don't affect circuit for permanent errors)
        state: current?.state ?? 'healthy',
        consecutive_failures: current?.consecutive_failures ?? 0,
        circuit_opened_at: current?.circuit_opened_at ?? null,
        // Record the error for visibility
        last_failure_at: now,
        last_failure_code: errorCode,
        last_failure_error: errorMessage,
        updated_at: now,
      },
      {
        onConflict: 'workspace_id,service_type',
        ignoreDuplicates: false,
      }
    )
    .select()
    .returns<ServiceHealthRow[]>()
    .single()

  if (error) {
    throw new Error(`Failed to record permanent error: ${error.message}`)
  }

  return data as ServiceHealthRow
}

/**
 * Transition to half-open state for recovery testing
 * Called when recovery timeout has elapsed
 *
 * Uses optimistic locking - only transitions if still in 'unavailable' state.
 * Returns null if another request already transitioned (prevents race condition).
 *
 * @returns The updated record, or null if transition was not performed
 */
export async function transitionToHalfOpen(
  workspaceId: string,
  serviceType: ServiceType
): Promise<ServiceHealthRow | null> {
  const supabase = await createServerSupabaseClient()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .update({
      state: 'degraded',
      updated_at: now,
    })
    .eq('workspace_id', workspaceId)
    .eq('service_type', serviceType)
    .eq('state', 'unavailable') // Only transition if currently unavailable (optimistic lock)
    .select()
    .returns<ServiceHealthRow[]>()
    .single()

  if (error) {
    // PGRST116 = no rows found - another request already transitioned
    if (error.code === 'PGRST116') {
      return null
    }
    throw new Error(`Failed to transition to half-open: ${error.message}`)
  }

  return data as ServiceHealthRow
}

/**
 * Reset circuit breaker to healthy state (manual reset by admin)
 */
export async function resetServiceHealth(
  workspaceId: string,
  serviceType: ServiceType
): Promise<ServiceHealthRow> {
  const supabase = await createServerSupabaseClient()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .upsert(
      {
        workspace_id: workspaceId,
        service_type: serviceType,
        state: 'healthy',
        consecutive_failures: 0,
        circuit_opened_at: null,
        updated_at: now,
      },
      {
        onConflict: 'workspace_id,service_type',
        ignoreDuplicates: false,
      }
    )
    .select()
    .returns<ServiceHealthRow[]>()
    .single()

  if (error) {
    throw new Error(`Failed to reset service health: ${error.message}`)
  }

  return data as ServiceHealthRow
}

/**
 * Delete service health record (e.g., when config is removed)
 */
export async function deleteServiceHealth(
  workspaceId: string,
  serviceType: ServiceType
): Promise<void> {
  const supabase = await createServerSupabaseClient()

  const { error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('service_type', serviceType)

  if (error) {
    throw new Error(`Failed to delete service health: ${error.message}`)
  }
}

/**
 * Check if circuit allows execution
 * Returns whether request should proceed, with reason if blocked
 */
export async function canExecuteService(
  workspaceId: string,
  serviceType: ServiceType
): Promise<{
  allowed: boolean
  state: HealthState
  reason?: string
}> {
  const health = await getServiceHealth(workspaceId, serviceType)

  // No record means healthy (never had issues)
  if (!health) {
    return { allowed: true, state: 'healthy' }
  }

  if (health.state === 'healthy' || health.state === 'degraded') {
    return { allowed: true, state: health.state }
  }

  // Unavailable - check if recovery timeout elapsed
  if (health.state === 'unavailable' && health.circuit_opened_at) {
    const openedAt = new Date(health.circuit_opened_at).getTime()
    const elapsed = Date.now() - openedAt

    if (elapsed >= CIRCUIT_DEFAULTS.RECOVERY_TIMEOUT_MS) {
      // Timeout elapsed, attempt transition to half-open for test request
      // Uses optimistic locking - only one request wins the transition
      const transitioned = await transitionToHalfOpen(workspaceId, serviceType)

      if (transitioned) {
        // This request won the race - allow it as the test request
        return { allowed: true, state: 'degraded' }
      }

      // Another request already transitioned - reject to prevent flooding
      // The winning request is already testing the service
      return {
        allowed: false,
        state: 'degraded',
        reason: 'Service is being tested by another request. Please retry shortly.',
      }
    }

    // Still in timeout period
    const remainingMs = CIRCUIT_DEFAULTS.RECOVERY_TIMEOUT_MS - elapsed
    const remainingSec = Math.ceil(remainingMs / 1000)
    return {
      allowed: false,
      state: 'unavailable',
      reason: `Service unavailable. Circuit breaker will allow retry in ${remainingSec}s.`,
    }
  }

  // Unavailable but no circuit_opened_at (shouldn't happen, but handle gracefully)
  return {
    allowed: false,
    state: 'unavailable',
    reason: 'Service unavailable due to repeated failures.',
  }
}

/**
 * Get all unhealthy services (admin monitoring use)
 */
export async function getUnhealthyServices(): Promise<ServiceHealthRow[]> {
  const supabase = await createSupabaseAdminClient()

  const { data, error } = await supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- table not in generated types
    .from('service_health' as any)
    .select('*')
    .neq('state', 'healthy')
    .order('updated_at', { ascending: false })
    .returns<ServiceHealthRow[]>()

  if (error) {
    throw new Error(`Failed to get unhealthy services: ${error.message}`)
  }

  return data || []
}

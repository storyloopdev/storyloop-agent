/**
 * System Health Service
 *
 * Provides health check functionality for the application.
 * Used by both the /api/health endpoint and the /status page.
 */

import { validateStartupConfiguration } from '@/lib/startup-validation'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { sharedEnv } from '@shared/env'

export interface DatabaseCheck {
  status: 'pass' | 'fail'
  latency_ms?: number
  error?: string
}

export interface ConfigurationCheck {
  status: 'pass' | 'fail'
  errors?: string[]
  warnings?: string[]
}

export interface SystemHealthResult {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: string
  version: string
  environment: string
  checks: {
    configuration: ConfigurationCheck
    database: DatabaseCheck
  }
}

/**
 * Check database connectivity and latency
 */
export async function checkDatabase(): Promise<DatabaseCheck> {
  const start = Date.now()

  try {
    const supabase = createSupabaseAdminClient()
    const { error } = await supabase.from('workspaces').select('id').limit(1)
    const latency = Date.now() - start

    if (error) {
      return { status: 'fail', error: error.message, latency_ms: latency }
    }

    return { status: 'pass', latency_ms: latency }
  } catch (error) {
    return {
      status: 'fail',
      error: error instanceof Error ? error.message : 'Unknown database error',
      latency_ms: Date.now() - start,
    }
  }
}

/**
 * Run all system health checks
 */
export async function getSystemHealth(): Promise<SystemHealthResult> {
  const configValidation = validateStartupConfiguration()
  const dbCheck = await checkDatabase()

  // Determine overall status
  let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'
  if (!configValidation.valid || dbCheck.status === 'fail') {
    status = 'unhealthy'
  } else if (configValidation.warnings.length > 0) {
    status = 'degraded'
  }

  return {
    status,
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '0.1.0',
    environment: sharedEnv.nodeEnv,
    checks: {
      configuration: {
        status: configValidation.valid ? 'pass' : 'fail',
        errors: configValidation.errors.length > 0 ? configValidation.errors : undefined,
        warnings: configValidation.warnings.length > 0 ? configValidation.warnings : undefined,
      },
      database: dbCheck,
    },
  }
}

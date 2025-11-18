/**
 * Health Check API Endpoint
 *
 * Provides health status of the application including configuration validation,
 * database connectivity, and system information.
 */

import { NextResponse } from 'next/server'
import { validateStartupConfiguration } from '@/lib/startup-validation'
import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { sharedEnv } from '@shared/env'

export const dynamic = 'force-dynamic'

interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy'
  timestamp: string
  version: string
  environment: string
  checks: {
    configuration: {
      status: 'pass' | 'fail'
      errors?: string[]
      warnings?: string[]
    }
    database: {
      status: 'pass' | 'fail'
      latency_ms?: number
      error?: string
    }
  }
}

/**
 * Check database connectivity and latency
 */
async function checkDatabase(): Promise<{
  status: 'pass' | 'fail'
  latency_ms?: number
  error?: string
}> {
  const start = Date.now()

  try {
    const supabase = createSupabaseAdminClient()

    // Simple query to check connectivity
    const { error } = await supabase.from('workspaces').select('id').limit(1)

    const latency = Date.now() - start

    if (error) {
      return {
        status: 'fail',
        error: error.message,
        latency_ms: latency,
      }
    }

    return {
      status: 'pass',
      latency_ms: latency,
    }
  } catch (error) {
    return {
      status: 'fail',
      error: error instanceof Error ? error.message : 'Unknown database error',
      latency_ms: Date.now() - start,
    }
  }
}

/**
 * GET /api/health
 *
 * Returns comprehensive health check information
 */
export async function GET() {
  const startTime = Date.now()

  // Validate configuration
  const configValidation = validateStartupConfiguration()

  // Check database
  const dbCheck = await checkDatabase()

  // Determine overall status
  let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'

  if (!configValidation.valid || dbCheck.status === 'fail') {
    status = 'unhealthy'
  } else if (configValidation.warnings.length > 0) {
    status = 'degraded'
  }

  const response: HealthCheckResponse = {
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

  const statusCode = status === 'healthy' ? 200 : status === 'degraded' ? 200 : 503

  return NextResponse.json(response, {
    status: statusCode,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Response-Time': `${Date.now() - startTime}ms`,
    },
  })
}

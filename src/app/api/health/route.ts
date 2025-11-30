/**
 * Health Check API Endpoint
 *
 * Provides health status of the application including configuration validation,
 * database connectivity, and system information.
 */

import { NextResponse } from 'next/server'
import { getSystemHealth } from '@/lib/services/system-health.service'

export const dynamic = 'force-dynamic'

/**
 * GET /api/health
 */
export async function GET() {
  const startTime = Date.now()
  const health = await getSystemHealth()

  const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503

  return NextResponse.json(health, {
    status: statusCode,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Response-Time': `${Date.now() - startTime}ms`,
    },
  })
}

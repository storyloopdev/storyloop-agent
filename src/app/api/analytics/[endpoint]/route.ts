/**
 * Tinybird Analytics Proxy
 *
 * Dynamic route that proxies analytics requests to Tinybird.
 * - Validates endpoint against allowlist
 * - Injects workspace_id from authenticated session
 * - Keeps Tinybird token server-side
 */

import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'

// Allowlisted Tinybird pipe endpoints
const ALLOWED_ENDPOINTS = [
  'quality_trend',
  'field_breakdown',
  'user_engagement',
  'daily_active_reviewers',
  'analytics_summary',
] as const

type AllowedEndpoint = (typeof ALLOWED_ENDPOINTS)[number]

function isAllowedEndpoint(endpoint: string): endpoint is AllowedEndpoint {
  return ALLOWED_ENDPOINTS.includes(endpoint as AllowedEndpoint)
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ endpoint: string }> }
) {
  try {
    // 1. Authenticate user
    await requireAuth()
    const workspaceId = await getCurrentWorkspaceId()

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'No workspace selected' },
        { status: 400 }
      )
    }

    // 2. Validate endpoint (allowlist)
    const { endpoint } = await params
    if (!isAllowedEndpoint(endpoint)) {
      return NextResponse.json(
        { error: 'Invalid analytics endpoint' },
        { status: 400 }
      )
    }

    // 3. Check Tinybird configuration
    const tinybirdHost = process.env.NEXT_PUBLIC_TINYBIRD_HOST
    const tinybirdToken = process.env.TINYBIRD_ADMIN_TOKEN

    if (!tinybirdHost || !tinybirdToken) {
      return NextResponse.json(
        { error: 'Analytics not configured' },
        { status: 503 }
      )
    }

    // 4. Build Tinybird URL with workspace_id injected
    const searchParams = new URLSearchParams(request.nextUrl.searchParams)
    searchParams.set('workspace_id', workspaceId)

    const tinybirdUrl = new URL(
      `/v0/pipes/${endpoint}.json`,
      tinybirdHost
    )
    tinybirdUrl.search = searchParams.toString()

    // 5. Forward request to Tinybird
    const response = await fetch(tinybirdUrl.toString(), {
      headers: {
        Authorization: `Bearer ${tinybirdToken}`,
      },
      // Cache for 30 seconds on the server
      next: { revalidate: 30 },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[Analytics] Tinybird error for ${endpoint}:`, errorText)

      // Return appropriate error status
      if (response.status === 429) {
        return NextResponse.json(
          { error: 'Rate limit exceeded' },
          { status: 429 }
        )
      }

      return NextResponse.json(
        { error: 'Analytics query failed' },
        { status: response.status >= 500 ? 502 : response.status }
      )
    }

    const data = await response.json()

    // 6. Return data with cache headers
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'private, max-age=30',
      },
    })
  } catch (error) {
    console.error('[Analytics] Proxy error:', error)

    // Handle auth errors
    if (error instanceof Error && error.message.includes('Unauthorized')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

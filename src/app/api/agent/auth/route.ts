import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import type { AuthAgentRequest, AuthAgentResponse } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/auth
 * Authenticate an agent using API key
 */
export async function POST(request: NextRequest) {
  try {
    // Get API key from Authorization header or body
    const authHeader = request.headers.get('authorization')
    let apiKey: string | null = null

    if (authHeader?.startsWith('Bearer ')) {
      apiKey = authHeader.slice(7)
    } else {
      // Fall back to body
      const body = await request.json() as AuthAgentRequest
      apiKey = body.api_key
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      )
    }

    // Validate API key format
    if (!apiKey.startsWith('agnt_') || apiKey.length < 32) {
      return NextResponse.json(
        { error: 'Invalid API key format' },
        { status: 400 }
      )
    }

    // Authenticate the agent
    const authResult = await authenticateAgent(apiKey)

    if (!authResult) {
      return NextResponse.json(
        { error: 'Invalid or expired API key' },
        { status: 401 }
      )
    }

    if (!authResult.enabled) {
      return NextResponse.json(
        { error: 'Agent is disabled' },
        { status: 403 }
      )
    }

    const response: AuthAgentResponse = {
      workspace_id: authResult.workspace_id,
      workspace_name: authResult.workspace_name,
      agent_id: authResult.agent_id,
      enabled: authResult.enabled,
      config_version: authResult.config_version,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Agent authentication error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
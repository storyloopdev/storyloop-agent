import { NextRequest } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { problem } from '@/lib/api/problem'

/**
 * Agent authentication result returned on success
 */
export interface AgentAuthResult {
  agent_id: string
  workspace_id: string
  enabled: boolean
}

/**
 * Result type for requireAgentAuth - either success with auth or error response
 */
export type AgentAuthResponse =
  | { auth: AgentAuthResult; error?: never }
  | { auth?: never; error: ReturnType<typeof problem> }

/**
 * Authenticate an agent API request using Bearer token
 *
 * This helper extracts and validates the API key from the Authorization header,
 * returning either the authenticated agent context or an RFC 9457 error response.
 *
 * @example
 * export async function POST(request: NextRequest) {
 *   const { auth, error } = await requireAgentAuth(request)
 *   if (error) return error
 *
 *   // auth.workspace_id, auth.agent_id now available
 * }
 */
export async function requireAgentAuth(
  request: NextRequest
): Promise<AgentAuthResponse> {
  const authHeader = request.headers.get('authorization')

  if (!authHeader?.startsWith('Bearer ')) {
    return { error: problem('Authorization header required', 401) }
  }

  const apiKey = authHeader.slice(7)
  const authResult = await authenticateAgent(apiKey)

  if (!authResult) {
    return { error: problem('Invalid or expired API key', 401) }
  }

  if (!authResult.enabled) {
    return { error: problem('Agent is disabled', 403) }
  }

  return { auth: authResult }
}

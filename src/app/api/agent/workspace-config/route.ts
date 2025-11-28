import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { getworkspacesettings } from '@/lib/db/queries/settings'
import { decrypt } from '@/shared/crypto/encryption'

/**
 * GET /api/agent/workspace-config
 * Get workspace ADO and OpenAI configuration for authenticated agent
 * Returns decrypted credentials for agent runtime use
 */
export async function GET(request: NextRequest) {
  try {
    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Get workspace settings
    const workspace = await getworkspacesettings(auth.workspace_id)

    if (!workspace) {
      return NextResponse.json(
        { error: 'Workspace not found' },
        { status: 404 }
      )
    }

    // Prepare response with decrypted credentials
    const response: Record<string, string | null> = {
      // ADO Configuration
      ado_organization: workspace.ado_organization || null,
      ado_project: workspace.ado_project || null,
      ado_team: workspace.ado_team || null,
      ado_pat_token: null,

      // Azure OpenAI Configuration
      azure_openai_endpoint: workspace.suggestion_endpoint || null,
      azure_openai_deployment: workspace.suggestion_deployment || null,
      azure_openai_api_key: null,
      azure_openai_api_version: '2024-02-15-preview', // Default version
    }

    // Decrypt ADO PAT token if present
    if (workspace.ado_pat_token_encrypted) {
      try {
        response.ado_pat_token = decrypt(workspace.ado_pat_token_encrypted)
      } catch (error) {
        console.error('Failed to decrypt ADO PAT token:', error)
        // Don't fail the whole request, just skip the token
      }
    }

    // Decrypt Azure OpenAI API key if present
    if (workspace.suggestion_api_key_encrypted) {
      try {
        response.azure_openai_api_key = decrypt(workspace.suggestion_api_key_encrypted)
      } catch (error) {
        console.error('Failed to decrypt Azure OpenAI API key:', error)
        // Don't fail the whole request, just skip the key
      }
    }

    // Check if required configurations are present
    const hasAdoConfig = response.ado_organization && response.ado_project && response.ado_pat_token
    const hasOpenAiConfig = response.azure_openai_endpoint && response.azure_openai_deployment && response.azure_openai_api_key

    // Add metadata about configuration status
    const configStatus = {
      ado_configured: Boolean(hasAdoConfig),
      openai_configured: Boolean(hasOpenAiConfig),
    }

    return NextResponse.json({
      ...response,
      config_status: configStatus,
    })
  } catch (error) {
    console.error('Workspace config error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to get workspace config', 500, detail)
  }
}
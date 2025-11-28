import { NextRequest, NextResponse } from 'next/server'
import { problem } from '@/lib/api/problem'
import { requireAgentAuth } from '@/lib/auth/agent-guards'
import { recordAgentSignals } from '@/lib/db/queries/agent-signals'
import { updateAgentVersion } from '@/lib/db/queries/agent-versions'
import type { SignalRequest } from '@/lib/db/types/agent.types'

/**
 * POST /api/agent/signal
 * Ingest signals (heartbeats, logs, etc) from authenticated agent
 */
export async function POST(request: NextRequest) {
  try {
    const { auth, error } = await requireAgentAuth(request)
    if (error) return error

    // Parse request body
    const body = await request.json() as SignalRequest

    // Validate signals array
    if (!body.signals || !Array.isArray(body.signals) || body.signals.length === 0) {
      return NextResponse.json(
        { error: 'Signals array is required' },
        { status: 400 }
      )
    }

    // Validate signal types
    const validSignalTypes = [
      'heartbeat',
      'task_started',
      'task_completed',
      'task_failed',
      'log',
      'agent_starting',
      'agent_stopping',
      'config_updated',
      'error',
    ]

    for (const signal of body.signals) {
      if (!validSignalTypes.includes(signal.type)) {
        return NextResponse.json(
          { error: `Invalid signal type: ${signal.type}` },
          { status: 400 }
        )
      }

      if (signal.severity && !['debug', 'info', 'warn', 'error'].includes(signal.severity)) {
        return NextResponse.json(
          { error: `Invalid severity: ${signal.severity}` },
          { status: 400 }
        )
      }
    }

    // Record the signals
    await recordAgentSignals(
      auth.workspace_id,
      auth.agent_id,
      body.signals
    )

    // Update agent version if provided in heartbeat payload
    const heartbeatSignal = body.signals.find(s => s.type === 'heartbeat')
    if (heartbeatSignal?.payload?.version && typeof heartbeatSignal.payload.version === 'string') {
      await updateAgentVersion(auth.workspace_id, heartbeatSignal.payload.version)
    }

    return NextResponse.json({
      success: true,
      signals_recorded: body.signals.length
    })
  } catch (error) {
    console.error('Agent signal error:', error)
    const detail = error instanceof Error ? error.message : undefined
    return problem('Failed to process signal', 500, detail)
  }
}
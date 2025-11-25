import { createSupabaseAdminClient } from '@/lib/supabase/server'
import { updateCandidate } from '@/lib/db/queries/candidates'
import type { Database } from '@/lib/db/database.types'

export interface ConsensusTask {
  candidateId: string
}

export interface ConsensusResult {
  success: boolean
  consensusReached?: boolean
  message?: string
  error?: string
}

/**
 * Process consensus evaluation for AI suggestions.
 * When approval_count reaches approval_threshold, mark the candidate as approval_reached.
 * This service is called after each "yes" vote on an AI_SUGGESTION candidate.
 */
export async function processConsensusEvaluation(
  task: ConsensusTask,
): Promise<ConsensusResult> {
  const { candidateId } = task

  if (!candidateId) {
    return { success: false, error: 'Missing candidateId in task' }
  }

  const supabase = createSupabaseAdminClient()

  // Fetch candidate to get workspaceId and current approval state
  const { data: candidate, error: candidateError } = await supabase
    .from('candidates')
    .select('*')
    .eq('id', candidateId)
    .single()

  if (candidateError || !candidate) {
    return {
      success: false,
      error: candidateError?.message || 'Candidate not found',
    }
  }

  // Only process AI_SUGGESTION candidates
  if (candidate.kind !== 'AI_SUGGESTION') {
    return {
      success: true,
      consensusReached: false,
      message: `Skipped: candidate is ${candidate.kind}, not AI_SUGGESTION`,
    }
  }

  // Already processed
  if (candidate.approval_reached) {
    return {
      success: true,
      consensusReached: true,
      message: 'Consensus already reached',
    }
  }

  const workspaceId = candidate.workspace_id

  // Fetch workspace settings for threshold configuration
  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .select('approval_threshold, suggestion_points, first_approval_bonus')
    .eq('id', workspaceId)
    .single()

  if (workspaceError || !workspace) {
    return {
      success: false,
      error: workspaceError?.message || 'Workspace not found',
    }
  }

  const approvalCount = candidate.approval_count ?? 0
  const threshold = workspace.approval_threshold ?? 3

  // Check if threshold is met
  if (approvalCount < threshold) {
    return {
      success: true,
      consensusReached: false,
      message: `Approval count ${approvalCount}/${threshold} - threshold not yet met`,
    }
  }

  // Threshold met - mark as approved
  await updateCandidate(
    candidateId,
    {
      approval_reached: true,
      status: 'ACCEPTED',
    },
    workspaceId
  )

  return {
    success: true,
    consensusReached: true,
    message: `Consensus reached with ${approvalCount}/${threshold} approvals`,
  }
}

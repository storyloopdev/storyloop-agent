'use server'

import { authActionWithWorkspace } from '@/lib/actions'
import { getUserPointSummary } from '@/lib/db/queries/point-events'

/**
 * Get current user's total points
 */
export const getUserPoints = authActionWithWorkspace.action(async ({ ctx }) => {
  const summary = await getUserPointSummary(ctx.userId, ctx.workspaceId, {
    includeRecentEvents: false,
  })

  return {
    totalPoints: summary.totalPoints,
  }
})

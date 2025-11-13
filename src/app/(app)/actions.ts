'use server'

import { authActionWithOrg } from '@/lib/actions'
import { getUserPointSummary } from '@/lib/db/queries/point-events'

/**
 * Get current user's total points
 */
export const getUserPoints = authActionWithOrg.action(async ({ ctx }) => {
  const summary = await getUserPointSummary(ctx.userId, ctx.organizationId, {
    includeRecentEvents: false,
  })

  return {
    totalPoints: summary.totalPoints,
  }
})

'use server'

import { authAction } from '@/lib/actions'
import { getUserPointSummary } from '@/lib/db/queries/point-events'

/**
 * Get current user's total points
 */
export const getUserPoints = authAction.action(async ({ ctx }) => {
  const summary = await getUserPointSummary(ctx.userId, {
    includeRecentEvents: false,
  })

  return {
    totalPoints: summary.totalPoints,
  }
})

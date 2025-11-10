'use server'

import { authAction } from '@/lib/actions'
import { pointEventRepository } from '@shared/repositories/point-event.repository'

/**
 * Get current user's total points
 */
export const getUserPoints = authAction.action(async ({ ctx }) => {
  const summary = await pointEventRepository.getUserPointSummary(ctx.userId, {
    includeRecentEvents: false,
  })

  return {
    totalPoints: summary.totalPoints,
  }
})

'use server'

import { z } from 'zod'
import { publicAction } from '@/lib/actions'
import { pointEventRepository } from '@shared/repositories/point-event.repository'

const GetLeaderboardSchema = z.object({
  period: z.enum(['week', 'month', 'alltime']).optional().default('alltime'),
  limit: z.number().int().positive().max(200).optional().default(100),
  offset: z.number().int().nonnegative().optional().default(0),
})

/**
 * Fetch leaderboard with time-based filtering
 */
export const getLeaderboard = publicAction
  .schema(GetLeaderboardSchema)
  .action(async ({ parsedInput: { period, limit, offset } }) => {
    const leaders = await pointEventRepository.getLeaderboard({
      period,
      limit,
      offset,
    })

    return {
      leaders,
      period,
    }
  })

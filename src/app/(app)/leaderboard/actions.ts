'use server'

import { z } from 'zod'
import { publicAction } from '@/lib/actions'
import { getLeaderboard as getLeaderboardQuery } from '@/lib/db/queries/point-events'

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
    const leaders = await getLeaderboardQuery({
      period,
      limit,
      offset,
    })

    return {
      leaders,
      period,
    }
  })

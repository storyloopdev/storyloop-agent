'use server'

import { z } from 'zod'
import { authActionWithWorkspace } from '@/lib/actions'
import { getLeaderboard as getLeaderboardQuery } from '@/lib/db/queries/point-events'

const GetLeaderboardSchema = z.object({
  period: z.enum(['week', 'month', 'alltime']).optional().default('alltime'),
  limit: z.number().int().positive().max(200).optional().default(100),
  offset: z.number().int().nonnegative().optional().default(0),
})

/**
 * Fetch leaderboard with time-based filtering
 */
export const getLeaderboard = authActionWithWorkspace
  .schema(GetLeaderboardSchema)
  .action(async ({ parsedInput: { period, limit, offset }, ctx }) => {
    const leaders = await getLeaderboardQuery(ctx.workspaceId, {
      period,
      limit,
      offset,
    })

    return {
      leaders,
      period,
    }
  })

'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { adminAction } from '@/lib/actions'
import { queueOperationsService } from '@/lib/services/queue-operations.service'

export const clearPendingQueueAction = adminAction
  .schema(z.object({}))
  .action(async ({ ctx }) => {
    const result = await queueOperationsService.clearPendingQueue(ctx.workspaceId)
    revalidatePath('/settings/agents/actions')
    revalidatePath('/settings/agents/dashboard')
    return result
  })

export const retryFailedTasksAction = adminAction
  .schema(z.object({}))
  .action(async ({ ctx }) => {
    const result = await queueOperationsService.retryFailedTasks(ctx.workspaceId)
    revalidatePath('/settings/agents/actions')
    revalidatePath('/settings/agents/dashboard')
    return result
  })

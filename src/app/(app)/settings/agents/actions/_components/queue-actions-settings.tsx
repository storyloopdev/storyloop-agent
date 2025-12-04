'use client'

/**
 * QueueActionsSettings - Client Component
 *
 * Must be client: Uses useAction hook for imperative button click handling
 * and useState for confirmation dialog state management.
 */

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/button'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/alert-dialog'
import { toast } from 'sonner'
import { clearPendingQueueAction, retryFailedTasksAction } from '../actions'

interface QueueActionsSettingsProps {
  queueStats: {
    pending: number
    failed: number
  }
}

type ActionType = 'clear' | 'retry' | null

export function QueueActionsSettings({ queueStats }: QueueActionsSettingsProps) {
  const [confirmAction, setConfirmAction] = useState<ActionType>(null)

  const clearAction = useAction(clearPendingQueueAction, {
    onSuccess: ({ data }) => {
      toast.success(`Cleared ${data?.cleared ?? 0} pending tasks`)
      setConfirmAction(null)
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? 'Failed to clear queue')
      setConfirmAction(null)
    },
  })

  const retryAction = useAction(retryFailedTasksAction, {
    onSuccess: ({ data }) => {
      toast.success(`Retrying ${data?.retried ?? 0} failed tasks`)
      setConfirmAction(null)
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? 'Failed to retry tasks')
      setConfirmAction(null)
    },
  })

  const isExecuting = clearAction.isExecuting || retryAction.isExecuting

  const handleConfirm = () => {
    switch (confirmAction) {
      case 'clear':
        clearAction.execute({})
        break
      case 'retry':
        retryAction.execute({})
        break
    }
  }

  const getConfirmationContent = () => {
    switch (confirmAction) {
      case 'clear':
        return {
          title: 'Clear pending queue?',
          description: `This will permanently delete ${queueStats.pending} pending tasks. This action cannot be undone.`,
        }
      case 'retry':
        return {
          title: 'Retry failed tasks?',
          description: `This will reset ${queueStats.failed} failed tasks back to pending status so they can be processed again.`,
        }
      default:
        return { title: '', description: '' }
    }
  }

  const confirmation = getConfirmationContent()

  return (
    <>
      <SettingsCard>
        <SettingsRow
          label="Clear pending queue"
          description={
            queueStats.pending > 0
              ? `${queueStats.pending} task${queueStats.pending === 1 ? '' : 's'} waiting to be processed`
              : 'No pending tasks'
          }
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmAction('clear')}
            disabled={queueStats.pending === 0 || isExecuting}
          >
            {clearAction.isExecuting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Clear all'
            )}
          </Button>
        </SettingsRow>

        <SettingsRow
          label="Retry failed tasks"
          description={
            queueStats.failed > 0
              ? `${queueStats.failed} task${queueStats.failed === 1 ? '' : 's'} failed and can be retried`
              : 'No failed tasks'
          }
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmAction('retry')}
            disabled={queueStats.failed === 0 || isExecuting}
          >
            {retryAction.isExecuting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Retry all'
            )}
          </Button>
        </SettingsRow>
      </SettingsCard>

      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmation.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmation.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isExecuting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={isExecuting}>
              {isExecuting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                'Confirm'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

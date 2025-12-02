'use client'

/**
 * StatusPoller - Client Component
 *
 * Must be client: useEffect for polling, useRouter for refresh.
 * Auto-polls every 5 seconds when status is 'awaiting_connection'.
 */

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface StatusPollerProps {
  status: string
}

export function StatusPoller({ status }: StatusPollerProps) {
  const router = useRouter()

  useEffect(() => {
    if (status !== 'awaiting_connection') return

    const poll = setInterval(async () => {
      try {
        const response = await fetch('/api/workspace/agent-status')
        const data = await response.json()
        if (data.status === 'online') {
          router.refresh()
        }
      } catch (error) {
        console.error('Failed to poll agent status:', error)
      }
    }, 5000)

    return () => clearInterval(poll)
  }, [status, router])

  return null
}

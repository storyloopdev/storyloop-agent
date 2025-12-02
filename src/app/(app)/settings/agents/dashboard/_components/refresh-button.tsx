'use client'

/**
 * RefreshButton - Client Component
 *
 * Must be client: onClick handler, useState for loading state.
 * Polls agent status API and refreshes the page when agent comes online.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import { RefreshCw } from 'lucide-react'

export function RefreshButton() {
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(false)

  const checkStatus = async () => {
    setIsChecking(true)
    try {
      const response = await fetch('/api/workspace/agent-status')
      const data = await response.json()
      if (data.status === 'online') {
        router.refresh()
      }
    } catch (error) {
      console.error('Failed to check agent status:', error)
    } finally {
      setIsChecking(false)
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={checkStatus}
      disabled={isChecking}
      className="h-7 px-2 text-xs"
    >
      <RefreshCw className={`h-3 w-3 mr-1.5 ${isChecking ? 'animate-spin' : ''}`} />
      Check
    </Button>
  )
}

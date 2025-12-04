'use client'

/**
 * AnalyzeButton - Client Component
 *
 * Must be client because:
 * - Uses useState for loading state
 * - Uses fetch to trigger analysis
 * - Uses router.refresh for revalidation
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/button'

interface AnalyzeButtonProps {
  workspaceId: string
}

export function AnalyzeButton({ workspaceId }: AnalyzeButtonProps) {
  const router = useRouter()
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true)

    try {
      const response = await fetch('/api/analytics/quality-hints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, limit: 200 }),
      })

      if (!response.ok) {
        throw new Error('Failed to run analysis')
      }

      // Refresh to get updated patterns
      router.refresh()
    } catch (error) {
      console.error('Analysis error:', error)
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <Button
      onClick={handleRunAnalysis}
      disabled={isAnalyzing}
      variant="outline"
      size="sm"
    >
      <RefreshCw className={`h-4 w-4 mr-2 ${isAnalyzing ? 'animate-spin' : ''}`} />
      {isAnalyzing ? 'Analyzing...' : 'Analyze'}
    </Button>
  )
}

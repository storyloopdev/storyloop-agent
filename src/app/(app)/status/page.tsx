import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { StatusClient } from './status-client'

export const metadata: Metadata = {
  title: 'Storyloop · System Status',
  description: 'System health and service status',
}

export const dynamic = 'force-dynamic'

export default async function StatusPage() {
  // Ensure user is authenticated
  await requireAuth()

  // Get workspace context
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error('No workspace context')
  }

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col items-center px-4 py-8">
      {/* Minimal header with back link */}
      <div className="mb-8 w-full max-w-2xl">
        <Link
          href="/review"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Review
        </Link>
      </div>

      {/* Page title */}
      <div className="mb-6 w-full max-w-2xl text-center">
        <h1 className="text-xl font-semibold">System Status</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Application and service health
        </p>
      </div>

      {/* Health checks */}
      <StatusClient workspaceId={workspaceId} />
    </div>
  )
}

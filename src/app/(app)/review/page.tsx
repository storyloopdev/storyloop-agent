import type { Metadata } from 'next'

import { Suspense } from 'react'
import Link from 'next/link'

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { auth } from '@/lib/auth/config'
import { getNextCandidate } from '@shared/feed'
import { setupService } from '@shared/services/setup.service'
import type { ReviewCandidate } from '@shared/types'
import { DEFAULT_METADATA_FIELDS, type MetadataFieldId, isMetadataFieldId } from '@shared/metadata'

import ReviewClient from './ReviewClient'
import ReviewLoading from './loading'

export const metadata: Metadata = {
  title: 'adno · Clarity review',
  description: 'Review and reinforce clarity of Azure DevOps work items',
}

export const revalidate = 0
export const dynamic = 'force-dynamic'

export default async function ReviewPage() {
  // Check if ADO is configured
  const isADOConfigured = await setupService.isADOConfigured()

  if (!isADOConfigured) {
    const session = await auth()
    const isAdmin = session?.user?.role === 'ADMIN'

    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <Card className="w-full max-w-lg border-border/40 bg-white/95">
          <CardContent className="p-8 text-center space-y-4">
            <div className="rounded-full bg-zinc-100 w-16 h-16 flex items-center justify-center mx-auto">
              <svg
                className="w-8 h-8 text-zinc-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-zinc-900">
              {isAdmin ? 'Azure DevOps Not Configured' : 'System Not Ready'}
            </h2>
            <p className="text-zinc-600">
              {isAdmin
                ? 'Before you can review work items, you need to configure your Azure DevOps connection.'
                : 'The workspace administrator needs to configure Azure DevOps before you can start reviewing work items.'}
            </p>
            {isAdmin && (
              <div className="pt-4">
                <Link href="/settings">
                  <Button size="lg" className="w-full">
                    Go to Settings
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  const [candidate, clarityEnabled, configuration] = await Promise.all([
    getNextCandidate(),
    setupService.hasClarityConfiguration(),
    setupService.getConfiguration(),
  ])

  const configuredFields = configuration?.metadataFields?.filter(isMetadataFieldId) ?? []
  const metadataFields = (configuredFields.length > 0
    ? configuredFields
    : DEFAULT_METADATA_FIELDS) as MetadataFieldId[]

  return (
    <div className="min-h-screen bg-zinc-100 pb-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 lg:flex-row lg:items-start">
        <Suspense fallback={<ReviewLoading />}>
          <ReviewBody
            candidate={candidate}
            clarityEnabled={clarityEnabled}
            metadataFields={metadataFields}
          />
        </Suspense>
      </main>
    </div>
  )
}

function ReviewBody({
  candidate,
  clarityEnabled,
  metadataFields,
}: {
  candidate: ReviewCandidate | null
  clarityEnabled: boolean
  metadataFields: MetadataFieldId[]
}) {
  if (!candidate) {
    return (
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-zinc-900/90">
          <CardContent className="p-8">
            <div className="space-y-6 text-center">
              <h2 className="text-2xl font-semibold">Everything's up to date</h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                There isn't anything left to review right now. Check back soon.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-1 justify-center">
      <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-zinc-900/90">
        <CardContent className="p-8">
          <ReviewClient
            key={candidate.id}
            initialCandidate={candidate}
            clarityEnabled={clarityEnabled}
            metadataFields={metadataFields}
          />
        </CardContent>
      </Card>
    </div>
  )
}


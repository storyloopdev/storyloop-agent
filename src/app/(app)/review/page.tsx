import type { Metadata } from 'next'

import { Suspense } from 'react'

import { Card, CardContent } from '@/components/card'
import { requireSetupCompletion } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getNextCandidate } from '@shared/feed'
import { setupService } from '@shared/services/setup.service'
import type { ReviewCandidate } from '@shared/types'
import { DEFAULT_METADATA_FIELDS, type MetadataFieldId, isMetadataFieldId } from '@shared/metadata'

import { ReviewContainer } from './review-container'
import { VoteHandler } from './vote-handler'
import ReviewLoading from './loading'

export const metadata: Metadata = {
  title: 'adno · Clarity review',
  description: 'Review and reinforce clarity of Azure DevOps work items',
}

export const revalidate = 0
export const dynamic = 'force-dynamic'

export default async function ReviewPage() {
  // Guard ensures setup is complete (redirects admins to /settings/ado if not)
  await requireSetupCompletion()

  // Get workspace context
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    throw new Error('No workspace context')
  }

  const [candidate, clarityEnabled, configuration] = await Promise.all([
    getNextCandidate(workspaceId),
    setupService.hasClarityConfiguration(workspaceId),
    setupService.getConfiguration(workspaceId),
  ])

  const configuredFields = configuration?.metadata_fields?.filter(isMetadataFieldId) ?? []
  const metadataFields = (configuredFields.length > 0
    ? configuredFields
    : DEFAULT_METADATA_FIELDS) as MetadataFieldId[]

  return (
    <div className="min-h-screen bg-zinc-100 pb-16 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 lg:flex-row lg:items-start">
        <Suspense fallback={<ReviewLoading />}>
          <ReviewBody
            candidate={candidate}
            clarityEnabled={clarityEnabled}
            metadataFields={metadataFields}
            approvalThreshold={3}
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
  approvalThreshold,
}: {
  candidate: ReviewCandidate | null
  clarityEnabled: boolean
  metadataFields: MetadataFieldId[]
  approvalThreshold: number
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
    <ReviewContainer
      candidate={candidate}
      clarityEnabled={clarityEnabled}
      metadataFields={metadataFields}
      approvalThreshold={approvalThreshold}
    >
      <VoteHandler
        key={candidate.id}
        candidate={candidate}
        clarityEnabled={clarityEnabled}
      />
    </ReviewContainer>
  )
}


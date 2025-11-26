import type { Metadata } from 'next'

import { Suspense } from 'react'

import { Card, CardContent } from '@/components/card'
import { requireSetupCompletion } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getNextCandidate } from '@shared/feed'
import { setupService } from '@shared/services/setup.service'
import type { ReviewCandidate } from '@shared/types'
import { DEFAULT_METADATA_FIELDS, type MetadataFieldId, isMetadataFieldId } from '@shared/metadata'

import { ReviewLayout } from './review-layout'
import { VoteInteraction } from './vote-interaction'
import ReviewLoading from './loading'

export const metadata: Metadata = {
  title: 'adno · Review',
  description: 'Review and validate Azure DevOps work items',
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

  const [candidate, suggestionEnabled, configuration] = await Promise.all([
    getNextCandidate(workspaceId),
    setupService.hasSuggestionConfiguration(workspaceId),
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
            suggestionEnabled={suggestionEnabled}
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
  suggestionEnabled,
  metadataFields,
  approvalThreshold,
}: {
  candidate: ReviewCandidate | null
  suggestionEnabled: boolean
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
    <ReviewLayout
      candidate={candidate}
      suggestionEnabled={suggestionEnabled}
      metadataFields={metadataFields}
      approvalThreshold={approvalThreshold}
    >
      <VoteInteraction
        key={candidate.id}
        candidate={candidate}
        suggestionEnabled={suggestionEnabled}
      />
    </ReviewLayout>
  )
}


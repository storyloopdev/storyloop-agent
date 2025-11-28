import type { Metadata } from 'next'

import { Suspense } from 'react'

import { Inline } from '@/components/layout'
import { requireSetupCompletion } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getNextCandidate } from '@shared/feed'
import { setupService } from '@shared/services/setup.service'
import { DEFAULT_METADATA_FIELDS, type MetadataFieldId, isMetadataFieldId } from '@shared/metadata'

import { ReviewLayout } from './review-layout'
import { VoteInteraction } from './vote-interaction'
import { ReviewEmptyState } from './_components/review-empty-state'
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

  const [candidate, configuration] = await Promise.all([
    getNextCandidate(workspaceId),
    setupService.getConfiguration(workspaceId),
  ])

  const configuredFields = configuration?.metadata_fields?.filter(isMetadataFieldId) ?? []
  const metadataFields = (configuredFields.length > 0
    ? configuredFields
    : DEFAULT_METADATA_FIELDS) as MetadataFieldId[]

  return (
    <Inline align="start" className="w-full lg:flex-row">
      <Suspense fallback={<ReviewLoading />}>
        {!candidate ? (
          <div className="flex w-full flex-1 justify-center">
            <ReviewEmptyState />
          </div>
        ) : (
          <ReviewLayout
            candidate={candidate}
            metadataFields={metadataFields}
            approvalThreshold={3}
          >
            <VoteInteraction
              key={candidate.id}
              candidate={candidate}
            />
          </ReviewLayout>
        )}
      </Suspense>
    </Inline>
  )
}


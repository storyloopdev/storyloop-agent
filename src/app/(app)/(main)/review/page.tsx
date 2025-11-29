import type { Metadata } from 'next'

import { Suspense } from 'react'

import { Inline } from '@/components/layout'
import { requireSetupCompletion } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getNextCandidate } from '@shared/feed'
import { getMetadataFieldsConfig } from '@/lib/db/queries/settings'

import { ReviewLayout } from './review-layout'
import { VoteInteraction } from './vote-interaction'
import { ReviewDiagnostic } from './_components/review-diagnostic'
import { ReviewAllCaughtUp } from './_components/review-all-caught-up'
import { ReviewAllExcluded } from './_components/review-all-excluded'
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

  const [result, metadataFields] = await Promise.all([
    getNextCandidate(workspaceId),
    getMetadataFieldsConfig(workspaceId),
  ])

  return (
    <Inline align="start" className="w-full lg:flex-row">
      <Suspense fallback={<ReviewLoading />}>
        {/* Scenario 1 & 2: Config incomplete or error → Show diagnostic health check */}
        {(result.status === 'error' ||
          (result.status === 'empty' && result.reason === 'no_fields_configured')) && (
          <div className="flex w-full flex-1 justify-center">
            <ReviewDiagnostic result={result} />
          </div>
        )}

        {/* Scenario 3: Genuinely empty → Show engaging empty state */}
        {result.status === 'empty' && result.reason === 'no_pending_candidates' && (
          <div className="flex w-full flex-1 justify-center">
            <ReviewAllCaughtUp />
          </div>
        )}

        {/* Scenario 4: All candidates excluded by rules → Guide to settings */}
        {result.status === 'empty' && result.reason === 'all_candidates_excluded' && (
          <div className="flex w-full flex-1 justify-center">
            <ReviewAllExcluded />
          </div>
        )}

        {/* Happy path: Show review interface */}
        {result.status === 'success' && (
          <ReviewLayout
            candidate={result.candidate}
            metadataFields={metadataFields}
            approvalThreshold={3}
          >
            <VoteInteraction
              key={result.candidate.id}
              candidate={result.candidate}
            />
          </ReviewLayout>
        )}
      </Suspense>
    </Inline>
  )
}


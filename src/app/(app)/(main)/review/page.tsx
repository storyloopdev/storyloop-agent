import type { Metadata } from 'next'

import { Suspense } from 'react'

import { Inline } from '@/components/layout'
import { requireSetupCompletion } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getNextCandidate } from '@shared/feed'
import { getMetadataFieldsConfig } from '@/lib/db/queries/settings'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'

import { ReviewLayout } from './review-layout'
import { VoteInteraction } from './vote-interaction'
import { ReviewDiagnostic } from './_components/review-diagnostic'
import { ReviewAllCaughtUp } from './_components/review-all-caught-up'
import ReviewLoading from './loading'

export const metadata: Metadata = {
  title: 'Storyloop | Review',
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

  const [result, metadataFields, workspace] = await Promise.all([
    getNextCandidate(workspaceId),
    getMetadataFieldsConfig(workspaceId),
    findWorkspaceById(workspaceId),
  ])

  const workspaceName = workspace?.name

  return (
    <Inline align="start" className="flex-1 w-full lg:flex-row gap-6">
      <Suspense fallback={<ReviewLoading />}>
        {/* Scenario 1 & 2: Config incomplete or error → Show diagnostic health check */}
        {(result.status === 'error' ||
          (result.status === 'empty' && result.reason === 'no_fields_configured')) && (
          <div className="flex w-full flex-1 justify-center">
            <ReviewDiagnostic result={result} workspaceId={workspaceId} workspaceName={workspaceName} />
          </div>
        )}

        {/* Scenario 3: No candidates to review (empty or all excluded) */}
        {result.status === 'empty' &&
          (result.reason === 'no_pending_candidates' || result.reason === 'all_candidates_excluded') && (
            <div className="flex w-full flex-1 justify-center">
              <ReviewAllCaughtUp workspaceId={workspaceId} workspaceName={workspaceName} />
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


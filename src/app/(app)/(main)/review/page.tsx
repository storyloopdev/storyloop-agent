import type { Metadata } from 'next'

import { Suspense } from 'react'

import { requireSetupCompletion } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getNextCandidate } from '@shared/feed'
import { getMetadataFieldsConfig } from '@/lib/db/queries/settings'
import { findWorkspaceById } from '@/lib/db/queries/workspaces'
import { listCommentsForCandidate } from '@/lib/db/queries/review-comments'
import { findUserById } from '@/lib/db/queries/users'

import { Stack } from '@/components/layout/stack'
import { ReviewLayout } from './review-layout'
import { VoteInteraction } from './vote-interaction'
import { ReviewDiagnostic } from './_components/review-diagnostic'
import { ReviewAllCaughtUp } from './_components/review-all-caught-up'
import { CommentsSection } from './_components/comments-section'
import ReviewLoading from './loading'

export const metadata: Metadata = {
  title: 'Storyloop | Review',
  description: 'Review and validate Azure DevOps work items',
}

export const revalidate = 0
export const dynamic = 'force-dynamic'

export default async function ReviewPage() {
  // Guard ensures setup is complete (redirects admins to /settings/ado if not)
  const session = await requireSetupCompletion()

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

  // Get current user's display name for comments
  const currentUserName = (session.user.user_metadata?.name as string) ||
                          (session.user.user_metadata?.username as string) ||
                          session.user.email?.split('@')[0] ||
                          'Anonymous'

  return (
    <Suspense fallback={<ReviewLoading />}>
      {/* Scenario 1 & 2: Config incomplete or error → Show diagnostic health check */}
      {(result.status === 'error' ||
        (result.status === 'empty' && result.reason === 'no_fields_configured')) && (
        <Stack align="center" className="w-full flex-1 py-6">
          <ReviewDiagnostic result={result} workspaceId={workspaceId} workspaceName={workspaceName} />
        </Stack>
      )}

      {/* Scenario 3: No candidates to review */}
      {result.status === 'empty' && result.reason === 'no_pending_candidates' && (
        <Stack align="center" className="w-full flex-1 py-6">
          <ReviewAllCaughtUp workspaceId={workspaceId} workspaceName={workspaceName} />
        </Stack>
      )}

      {/* Happy path: Show review interface */}
      {result.status === 'success' && (
        <ReviewContent
          candidate={result.candidate}
          metadataFields={metadataFields}
          workspaceId={workspaceId}
          currentUserName={currentUserName}
        />
      )}
    </Suspense>
  )
}

// Separate component to handle async comment fetching
async function ReviewContent({
  candidate,
  metadataFields,
  workspaceId,
  currentUserName,
}: {
  candidate: import('@shared/types').ReviewCandidate
  metadataFields: Awaited<ReturnType<typeof getMetadataFieldsConfig>>
  workspaceId: string
  currentUserName: string
}) {
  // Fetch comments for this candidate
  const rawComments = await listCommentsForCandidate(candidate.id, workspaceId, 20)

  // Resolve author names for comments
  const authorIds = [...new Set(rawComments.map((c) => c.author_id))]
  const authorMap = new Map<string, string>()

  await Promise.all(
    authorIds.map(async (id) => {
      const user = await findUserById(id)
      const name = (user?.user_metadata?.name as string) ||
                   (user?.user_metadata?.username as string) ||
                   user?.email?.split('@')[0] ||
                   'Anonymous'
      authorMap.set(id, name)
    })
  )

  const comments = rawComments.map((c) => ({
    id: c.id,
    content: c.content,
    dynamicFieldId: c.dynamic_field_id,
    fieldLabel: c.dynamic_field_id ? getFieldLabel(c.dynamic_field_id, candidate) : null,
    authorName: authorMap.get(c.author_id) || 'Anonymous',
    createdAt: c.created_at,
  }))

  return (
    <ReviewLayout
      candidate={candidate}
      metadataFields={metadataFields}
      approvalThreshold={3}
      commentsSection={
        <CommentsSection
          key={candidate.id}
          candidateId={candidate.id}
          dynamicFieldId={candidate.dynamicFieldId}
          fieldLabel={candidate.fieldLabel}
          initialComments={comments}
          currentUserName={currentUserName}
        />
      }
    >
      <VoteInteraction key={candidate.id} candidate={candidate} />
    </ReviewLayout>
  )
}

// Helper to get field label from dynamicFieldId
function getFieldLabel(dynamicFieldId: string, candidate: { fieldLabel?: string; dynamicFieldId?: string }): string | null {
  // If the comment was made on the same field as current, use that label
  if (dynamicFieldId === candidate.dynamicFieldId) {
    return candidate.fieldLabel || null
  }
  // Otherwise extract from the dynamic field ID (format: "field_<type>")
  const match = dynamicFieldId.match(/^field_(.+)$/)
  if (match) {
    return match[1].charAt(0).toUpperCase() + match[1].slice(1).replace(/_/g, ' ')
  }
  return null
}


/**
 * ReviewContainer - Server Component
 *
 * Handles all server-side rendering for the review interface.
 * Renders static content, field display, and context panel.
 * Only the vote controls are client-side.
 */

import { Card, CardContent } from '@/components/card'
import FieldSection from './_components/field-section'
import ContextPanel from './_components/context-panel'
import { ApprovalIndicator } from './_components/approval-indicator'
import type { ReviewCandidate } from '@shared/types'
import type { MetadataFieldId } from '@shared/metadata'

interface ReviewContainerProps {
  candidate: ReviewCandidate
  clarityEnabled: boolean
  metadataFields: MetadataFieldId[]
  approvalThreshold: number
  children: React.ReactNode // For the client-side vote controls
}

export function ReviewContainer({
  candidate,
  clarityEnabled,
  metadataFields,
  approvalThreshold,
  children,
}: ReviewContainerProps) {
  return (
    <>
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-zinc-900/90">
          <CardContent className="p-8">
            <div className="space-y-10">
              <FieldSection
                candidate={candidate}
                isLoadingNext={false}
                clarityEnabled={clarityEnabled}
                clarityReady={candidate.clarityReady}
                clarityError={null}
                isClarityScoring={false}
              />

              {candidate.kind === 'AI_SUGGESTION' && (
                <ApprovalIndicator
                  approvalCount={candidate.approvalCount || 0}
                  approvalThreshold={approvalThreshold}
                />
              )}

              {/* Client-side vote controls inserted here */}
              {children}
            </div>
          </CardContent>
        </Card>
      </div>

      <aside className="w-full max-w-sm">
        <ContextPanel candidate={candidate} metadataFields={metadataFields} />
      </aside>
    </>
  )
}
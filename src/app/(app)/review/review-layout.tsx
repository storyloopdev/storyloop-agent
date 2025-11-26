/**
 * ReviewLayout - Server Component
 *
 * Provides the layout structure for the review page including
 * field display, approval indicator, context panel, and slot for
 * interactive vote controls.
 */

import { Card, CardContent } from '@/components/card'
import FieldSection from './_components/field-section'
import ContextPanel from './_components/context-panel'
import { ApprovalIndicator } from './_components/approval-indicator'
import type { ReviewCandidate } from '@shared/types'
import type { MetadataFieldId } from '@shared/metadata'

interface ReviewLayoutProps {
  candidate: ReviewCandidate
  suggestionEnabled: boolean
  metadataFields: MetadataFieldId[]
  approvalThreshold: number
  children: React.ReactNode // For the client-side vote controls
}

export function ReviewLayout({
  candidate,
  suggestionEnabled,
  metadataFields,
  approvalThreshold,
  children,
}: ReviewLayoutProps) {
  return (
    <>
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-zinc-900/90">
          <CardContent className="p-8">
            <div className="space-y-10">
              <FieldSection
                candidate={candidate}
                isLoadingNext={false}
                suggestionEnabled={suggestionEnabled}
                suggestionReady={candidate.suggestionReady}
                suggestionError={null}
                isSuggestionScoring={false}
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
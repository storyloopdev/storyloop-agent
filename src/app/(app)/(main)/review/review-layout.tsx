/**
 * ReviewLayout - Server Component
 *
 * Two-column layout for the review page with:
 * - Main card as hero (prominent, shadow-lg)
 * - Context sidebar (always visible but secondary, shadow-sm)
 * - Vote controls in CardFooter (Storybook pattern)
 */

import { Card, CardContent, CardFooter } from '@/components/card'
import FieldSection from './_components/field-section'
import ContextPanel from './_components/context-panel'
import { ApprovalIndicator } from './_components/approval-indicator'
import type { ReviewCandidate } from '@shared/types'
import type { MetadataFieldConfig } from '@shared/metadata-fields'

interface ReviewLayoutProps {
  candidate: ReviewCandidate
  metadataFields: MetadataFieldConfig[]
  approvalThreshold: number
  children: React.ReactNode // For the client-side vote controls
}

export function ReviewLayout({
  candidate,
  metadataFields,
  approvalThreshold,
  children,
}: ReviewLayoutProps) {
  return (
    <>
      {/* Main review card - hero prominence */}
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-0 bg-card shadow-lg">
          <CardContent className="space-y-8 p-10">
            <FieldSection
              candidate={candidate}
              isLoadingNext={false}
            />

            {candidate.kind === 'AI_SUGGESTION' && (
              <ApprovalIndicator
                approvalCount={candidate.approvalCount || 0}
                approvalThreshold={approvalThreshold}
              />
            )}
          </CardContent>

          {/* Vote controls in footer (Storybook CardFooter pattern) */}
          <CardFooter className="justify-center gap-4">
            {children}
          </CardFooter>
        </Card>
      </div>

      {/* Context sidebar - secondary prominence */}
      <aside className="w-full max-w-sm">
        <ContextPanel candidate={candidate} metadataFields={metadataFields} />
      </aside>
    </>
  )
}
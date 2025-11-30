/**
 * ReviewLayout - Server Component
 *
 * Single-column hero layout for the review page with:
 * - Field content as the hero (prominent, breathing)
 * - Progressive disclosure for context (Sheet drawer)
 * - Vote controls in CardFooter (Storybook pattern)
 */

import { Card, CardContent, CardFooter } from '@/components/card'
import FieldSection from './_components/field-section'
import { ContextSheet } from './_components/context-sheet'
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
    <div className="flex w-full flex-1 justify-center py-8">
      <Card className="w-full max-w-3xl border-0 bg-card shadow-lg">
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

          {/* Progressive disclosure trigger for context */}
          <div className="flex justify-center">
            <ContextSheet candidate={candidate} metadataFields={metadataFields} />
          </div>
        </CardContent>

        {/* Vote controls in footer (Storybook CardFooter pattern) */}
        <CardFooter className="justify-center gap-4">
          {children}
        </CardFooter>
      </Card>
    </div>
  )
}
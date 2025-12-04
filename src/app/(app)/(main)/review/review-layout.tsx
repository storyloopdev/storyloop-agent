/**
 * ReviewLayout - Server Component
 *
 * VSCode-style layout with:
 * - Main card centered in viewport (field pill + content + vote controls)
 * - Comments section below card with thin border separator
 * - Context sidebar docked to browser right edge (fixed position)
 * - Mobile: sidebar hidden, accessible via Sheet
 */

import { Card, CardContent, CardFooter } from '@/components/card'
import {
  Sidebar,
  SidebarContent,
  SidebarProvider,
  SidebarInset,
} from '@/components/sidebar'
import FieldSection from './_components/field-section'
import ContextPanel from './_components/context-panel'
import { MobileContextSheet } from './_components/mobile-context-sheet'
import { ApprovalIndicator } from './_components/approval-indicator'
import { ReviewStatsBar } from './_components/review-stats-bar'
import type { ReviewCandidate } from '@shared/types'
import type { MetadataFieldConfig } from '@shared/metadata-fields'

interface ReviewLayoutProps {
  candidate: ReviewCandidate
  metadataFields: MetadataFieldConfig[]
  approvalThreshold: number
  children: React.ReactNode // For the client-side vote controls
  commentsSection?: React.ReactNode // For the comments section below the card
}

export function ReviewLayout({
  candidate,
  metadataFields,
  approvalThreshold,
  children,
  commentsSection,
}: ReviewLayoutProps) {
  return (
    <SidebarProvider defaultOpen={true} style={{ '--sidebar-width': '18rem' } as React.CSSProperties}>
      {/* Main content - transparent bg so only card has white background */}
      <SidebarInset className="flex flex-1 flex-col items-center py-6 px-4 bg-transparent">
        {/* Mobile: Context trigger + Stats bar */}
        <div className="w-full max-w-2xl mb-4 flex items-center justify-between">
          <ReviewStatsBar />
          <div className="lg:hidden">
            <MobileContextSheet candidate={candidate} metadataFields={metadataFields} />
          </div>
        </div>

        {/* Main review card */}
        <Card className="w-full max-w-2xl border-border/40 bg-card">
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

          {/* Vote controls in footer */}
          <CardFooter className="justify-center gap-4">
            {children}
          </CardFooter>
        </Card>

        {/* Comments section below card */}
        {commentsSection && (
          <div className="w-full max-w-2xl mt-6 pt-6 border-t border-border/30">
            {commentsSection}
          </div>
        )}
      </SidebarInset>

      {/* Docked sidebar - FIXED to browser right edge with subtle border */}
      <Sidebar side="right" className="border-l border-border/40">
        <SidebarContent className="p-5 pt-6">
          <ContextPanel candidate={candidate} metadataFields={metadataFields} />
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}

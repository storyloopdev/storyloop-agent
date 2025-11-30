'use client'

import { Info, ChevronRight } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/sheet'
import { ContextPanelContent } from './context-panel-content'
import type { MetadataFieldConfig } from '@shared/metadata-fields'
import type { ReviewCandidate } from '@shared/types'

interface ContextSheetProps {
  candidate: ReviewCandidate
  metadataFields: MetadataFieldConfig[]
}

export function ContextSheet({ candidate, metadataFields }: ContextSheetProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="group inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <Info className="size-4" />
          <span>View context</span>
          <ChevronRight className="size-3 transition-transform group-hover:translate-x-0.5" />
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Review Context</SheetTitle>
          <SheetDescription>
            Work item details and metadata
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex-1 overflow-y-auto">
          <ContextPanelContent candidate={candidate} metadataFields={metadataFields} />
        </div>
      </SheetContent>
    </Sheet>
  )
}

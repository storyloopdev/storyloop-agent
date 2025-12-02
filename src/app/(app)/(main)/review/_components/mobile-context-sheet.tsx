'use client'

import { Button } from '@/components/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/sheet'
import { Info } from 'lucide-react'
import ContextPanel from './context-panel'
import type { ReviewCandidate } from '@shared/types'
import type { MetadataFieldConfig } from '@shared/metadata-fields'

interface MobileContextSheetProps {
  candidate: ReviewCandidate
  metadataFields: MetadataFieldConfig[]
}

export function MobileContextSheet({ candidate, metadataFields }: MobileContextSheetProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Info className="h-4 w-4 mr-1.5" />
          Context
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80">
        <SheetHeader className="mb-6">
          <SheetTitle className="text-sm font-medium text-muted-foreground">
            Work Item Context
          </SheetTitle>
        </SheetHeader>
        <ContextPanel candidate={candidate} metadataFields={metadataFields} />
      </SheetContent>
    </Sheet>
  )
}

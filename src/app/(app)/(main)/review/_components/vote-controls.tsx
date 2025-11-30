import { X, Check } from 'lucide-react'

import { Button } from '@/components/button'
import { Kbd } from './kbd'
import type { ReviewCandidate, VoteResolution } from '@shared/types'

interface VoteControlsProps {
  candidate: ReviewCandidate
  isPending: boolean
  errorMessage: string | null
  onVote: (resolution: VoteResolution) => void
}

export default function VoteControls({
  candidate,
  isPending,
  errorMessage,
  onVote,
}: VoteControlsProps) {
  const fieldLabel = (candidate.fieldLabel || 'field').toLowerCase()
  const disabled = isPending

  return (
    <>
      {/* Error message on left side of footer */}
      {errorMessage && (
        <p className="mr-auto text-sm text-destructive" role="status">
          {errorMessage}
        </p>
      )}

      {/* Unclear button - negative action */}
      <Button
        type="button"
        variant="outline"
        size="xl"
        disabled={disabled}
        onClick={() => onVote('NO')}
        aria-label={`Mark ${fieldLabel} as unclear`}
        className="min-w-[160px] cursor-pointer justify-between transition-all hover:border-destructive/50 hover:bg-destructive/5"
      >
        <span className="flex items-center gap-2">
          <X className="size-5" aria-hidden />
          <span>Unclear</span>
        </span>
        <Kbd variant="muted" aria-hidden className="hidden sm:inline-flex">
          ←
        </Kbd>
      </Button>

      {/* Clear button - positive action */}
      <Button
        type="button"
        variant="default"
        size="xl"
        disabled={disabled}
        onClick={() => onVote('YES')}
        aria-label={`Mark ${fieldLabel} as clear`}
        className="min-w-[160px] cursor-pointer justify-between transition-all hover:scale-[1.02] hover:shadow-lg"
      >
        <span className="flex items-center gap-2">
          <Check className="size-5" aria-hidden />
          <span>Clear</span>
        </span>
        <Kbd variant="muted" aria-hidden className="hidden sm:inline-flex">
          →
        </Kbd>
      </Button>
    </>
  )
}

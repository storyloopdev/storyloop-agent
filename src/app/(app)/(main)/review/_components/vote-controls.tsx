import { X, Check } from 'lucide-react'

import { Button } from '@/components/button'
import { InfoBox } from '@/components/info-box'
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
      {/* Error message using InfoBox component */}
      {errorMessage && (
        <InfoBox variant="error" showIcon className="w-full">
          {errorMessage}
        </InfoBox>
      )}

      {/* Nope button - negative action */}
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={disabled}
        onClick={() => onVote('NO')}
        aria-label={`Vote nope on ${fieldLabel}`}
        className="min-w-[140px] cursor-pointer justify-between transition-all hover:border-destructive/50 hover:bg-destructive/5"
      >
        <span className="flex items-center gap-2">
          <X className="size-4" aria-hidden />
          <span>Nope</span>
        </span>
        <Kbd variant="muted" aria-hidden className="hidden sm:inline-flex">
          ←
        </Kbd>
      </Button>

      {/* Like button - positive action */}
      <Button
        type="button"
        variant="default"
        size="lg"
        disabled={disabled}
        onClick={() => onVote('YES')}
        aria-label={`Vote like on ${fieldLabel}`}
        className="min-w-[140px] cursor-pointer justify-between transition-all hover:scale-[1.01]"
      >
        <span className="flex items-center gap-2">
          <Check className="size-4" aria-hidden />
          <span>Like</span>
        </span>
        <Kbd variant="muted" aria-hidden className="hidden sm:inline-flex">
          →
        </Kbd>
      </Button>
    </>
  )
}

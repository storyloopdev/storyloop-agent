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
  const fieldLabel = candidate.field.toLowerCase().replace(/_/g, ' ')
  const disabled = isPending

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          size="default"
          disabled={disabled}
          onClick={() => onVote('NO')}
          aria-label={`Mark ${fieldLabel} as unclear`}
          className="min-w-[9rem] cursor-pointer justify-between px-4"
        >
          <span className="flex items-center gap-2">
            <X className="size-4" aria-hidden />
            <span>Unclear</span>
          </span>
          <Kbd aria-hidden className="hidden sm:inline-flex">
            ←
          </Kbd>
        </Button>
        <Button
          type="button"
          variant="default"
          size="default"
          disabled={disabled}
          onClick={() => onVote('YES')}
          aria-label={`Mark ${fieldLabel} as clear`}
          className="min-w-[9rem] cursor-pointer justify-between px-4"
        >
          <span className="flex items-center gap-2">
            <Check className="size-4" aria-hidden />
            <span>Clear</span>
          </span>
          <Kbd aria-hidden className="hidden sm:inline-flex">
            →
          </Kbd>
        </Button>
      </div>

      {errorMessage && (
        <p className="text-sm text-destructive" role="status">
          {errorMessage}
        </p>
      )}
    </div>
  )
}

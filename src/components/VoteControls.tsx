import { X, Check } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Kbd } from '@/components/ui/kbd'
import type { ReviewCandidate, VoteResolution } from '@shared/types'

interface VoteControlsProps {
  candidate: ReviewCandidate
  isPending: boolean
  errorMessage: string | null
  onVote: (resolution: VoteResolution) => void
  clarityEnabled?: boolean
  clarityReady?: boolean
  isClarityScoring?: boolean
  clarityError?: string | null
}

export default function VoteControls({
  candidate,
  isPending,
  errorMessage,
  onVote,
  clarityEnabled = false,
  clarityReady = false,
  isClarityScoring = false,
  clarityError = null,
}: VoteControlsProps) {
  const fieldLabel = candidate.field.toLowerCase().replace(/_/g, ' ')
  const clarityBlocking =
    clarityEnabled && !clarityError && (!clarityReady || isClarityScoring)
  const disabled = isPending || clarityBlocking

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

      {clarityBlocking && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400" role="status">
          Waiting for the clarity score before you decide…
        </p>
      )}

      {clarityError && (
        <p className="text-sm text-amber-600 dark:text-amber-400" role="status">
          {clarityError}
        </p>
      )}

      {errorMessage && (
        <p className="text-sm text-red-500" role="status">
          {errorMessage}
        </p>
      )}
    </div>
  )
}

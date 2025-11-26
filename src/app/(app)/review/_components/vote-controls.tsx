import { X, Check } from 'lucide-react'

import { Button } from '@/components/button'
import { Kbd } from './kbd'
import type { ReviewCandidate, VoteResolution } from '@shared/types'

interface VoteControlsProps {
  candidate: ReviewCandidate
  isPending: boolean
  errorMessage: string | null
  onVote: (resolution: VoteResolution) => void
  suggestionEnabled?: boolean
  suggestionReady?: boolean
  isSuggestionScoring?: boolean
  suggestionError?: string | null
}

export default function VoteControls({
  candidate,
  isPending,
  errorMessage,
  onVote,
  suggestionEnabled = false,
  suggestionReady = false,
  isSuggestionScoring = false,
  suggestionError = null,
}: VoteControlsProps) {
  const fieldLabel = candidate.field.toLowerCase().replace(/_/g, ' ')
  const suggestionBlocking =
    suggestionEnabled && !suggestionError && (!suggestionReady || isSuggestionScoring)
  const disabled = isPending || suggestionBlocking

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

      {suggestionBlocking && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400" role="status">
          Waiting for the suggestion score before you decide…
        </p>
      )}

      {suggestionError && (
        <p className="text-sm text-amber-600 dark:text-amber-400" role="status">
          {suggestionError}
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

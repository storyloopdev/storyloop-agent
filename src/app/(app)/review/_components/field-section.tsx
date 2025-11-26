import FieldPill from './field-pill'
import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { cn } from '@shared/utils'
import type { ReviewCandidate } from '@shared/types'
import { SUGGESTION_VIOLATION_DICTIONARY } from '@shared/suggestion/rules'
import ReactMarkdown, { type Components, type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface FieldSectionProps {
  candidate: ReviewCandidate
  isLoadingNext?: boolean
  suggestionEnabled?: boolean
  onRescore?: () => void
  isRescoring?: boolean
  suggestionReady?: boolean
  suggestionError?: string | null
  isSuggestionScoring?: boolean
}

export default function FieldSection({
  candidate,
  isLoadingNext = false,
  suggestionEnabled = false,
  onRescore,
  isRescoring = false,
  suggestionReady = false,
  suggestionError = null,
  isSuggestionScoring = false,
}: FieldSectionProps) {
  const isAcceptanceCriteria = candidate.field === 'ACCEPTANCE_CRITERIA'
  const showActiveField = candidate.field !== 'TITLE'
  const suggestionReport = candidate.suggestionReport ?? null
  const suggestionScore =
    typeof suggestionReport?.suggestionScore === 'number'
      ? suggestionReport.suggestionScore
      : typeof candidate.suggestionScore === 'number'
        ? candidate.suggestionScore
        : null
  const suggestionUpdatedAt = candidate.suggestionUpdatedAt ?? null

  return (
    <section className={cn('space-y-6 transition-opacity', isLoadingNext && 'opacity-60')}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FieldPill field={candidate.field} />
          {candidate.kind === 'AI_SUGGESTION' && (
            <Badge variant="outline" className="text-[10px] uppercase tracking-[0.3em] text-zinc-500">
              Suggestion
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <h1 className="break-words text-xl font-medium leading-snug text-zinc-700 dark:text-zinc-100/80">
          {candidate.title}
        </h1>

        {suggestionEnabled && (
          <SuggestionInsight
            score={suggestionScore}
            report={suggestionReport}
            updatedAt={suggestionUpdatedAt}
            onRescore={onRescore}
            isRescoring={isRescoring}
            isScoring={isSuggestionScoring}
            isReady={suggestionReady}
            errorMessage={suggestionError}
          />
        )}

        {showActiveField && (
          <div
            className={cn(
              isAcceptanceCriteria &&
                'rounded-xl border border-zinc-200 bg-zinc-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-900/50',
            )}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm] as Options['remarkPlugins']}
              components={markdownComponents}
            >
              {candidate.activeFieldValue}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </section>
  )
}

interface SuggestionInsightProps {
  score: number | null
  report: ReviewCandidate['suggestionReport'] | null
  updatedAt: string | null
  onRescore?: () => void
  isRescoring: boolean
  isScoring: boolean
  isReady: boolean
  errorMessage: string | null
}

function SuggestionInsight({
  score,
  report,
  updatedAt,
  onRescore,
  isRescoring,
  isScoring,
  isReady,
  errorMessage,
}: SuggestionInsightProps) {
  const topViolations = report?.violations?.slice(0, 3) ?? []
  const formattedUpdatedAt = formatSuggestionUpdatedAt(updatedAt)
  const hasReport = Boolean(report)
  const loadingLabel = isRescoring ? 'Rescoring…' : 'Scoring…'

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5 transition-colors dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-zinc-500 dark:text-zinc-400">
            Suggestion score
          </p>
          <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
            {isScoring && !isRescoring
              ? 'Evaluating against your rules…'
              : formattedUpdatedAt
                ? `Updated ${formattedUpdatedAt}`
                : 'AI feedback tailored to your rules'}
          </p>
        </div>
        <SuggestionScoreBadge score={score} isLoading={isScoring} loadingLabel={loadingLabel} size="lg" />
      </div>

      {!isReady && hasReport && !isRescoring && isScoring && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          Refreshing insights for the latest content…
        </p>
      )}

      {errorMessage && (
        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{errorMessage}</p>
      )}

      {hasReport ? (
        <div className="mt-4 space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
              Top signals
            </p>
            {topViolations.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {topViolations.map((violation) => (
                  <span
                    key={violation}
                    className="rounded-full border border-zinc-300 bg-zinc-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                    title={formatViolationDescription(violation)}
                  >
                    {violation}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">No violations detected.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-400">
              Rationale
            </p>
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">{report!.rationale}</p>
          </div>

          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold text-zinc-600 dark:text-zinc-200">Breakdown:</span>{' '}
            Title {report!.breakdown.title} • Description {report!.breakdown.description} • AC{' '}
            {report!.breakdown.acceptanceCriteria}
          </div>

          {onRescore ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRescore}
              disabled={isRescoring || isScoring}
            >
              {isRescoring || isScoring ? loadingLabel : 'Rescore'}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {isScoring
              ? 'Score is on the way - give it a moment.'
              : 'Score will appear once the AI finishes evaluating this work item.'}
          </p>
          {onRescore ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRescore}
              disabled={isRescoring || isScoring}
            >
              {isRescoring || isScoring ? loadingLabel : 'Run score'}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  )
}

interface SuggestionScoreBadgeProps {
  score: number | null
  isLoading: boolean
  size?: 'md' | 'lg'
  loadingLabel?: string
}

function SuggestionScoreBadge({
  score,
  isLoading,
  size = 'md',
  loadingLabel = 'Scoring…',
}: SuggestionScoreBadgeProps) {
  if (isLoading) {
    return (
      <Badge
        variant="soft"
        className={cn(
          'animate-pulse border border-zinc-300 text-xs uppercase tracking-[0.2em] text-zinc-600 dark:border-zinc-700 dark:text-zinc-300',
          size === 'lg' ? 'px-4 py-2 text-sm' : 'px-3 py-1',
        )}
      >
        {loadingLabel}
      </Badge>
    )
  }

  if (score === null || Number.isNaN(score)) {
    return (
      <Badge
        variant="outline"
        className={cn(
          'text-xs uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-300',
          size === 'lg' ? 'px-4 py-2 text-sm' : 'px-3 py-1',
        )}
      >
        Pending
      </Badge>
    )
  }

  const tone = resolveScoreTone(score)

  return (
    <Badge
      variant="soft"
      className={cn(
        'border text-xs font-semibold uppercase tracking-[0.2em]',
        tone.background,
        tone.text,
        tone.border,
        size === 'lg' ? 'px-4 py-2 text-sm' : 'px-3 py-1',
      )}
    >
      {score}%
    </Badge>
  )
}

function resolveScoreTone(score: number) {
  if (score >= 85) {
    return {
      background: 'bg-emerald-50',
      border: 'border border-emerald-200',
      text: 'text-emerald-700',
    }
  }

  if (score >= 65) {
    return {
      background: 'bg-amber-50',
      border: 'border border-amber-200',
      text: 'text-amber-700',
    }
  }

  return {
    background: 'bg-rose-50',
    border: 'border border-rose-200',
    text: 'text-rose-700',
  }
}

function formatViolationDescription(code: string): string {
  return (
    SUGGESTION_VIOLATION_DICTIONARY[code as keyof typeof SUGGESTION_VIOLATION_DICTIONARY] ??
    code.replace(/_/g, ' ')
  )
}

function formatSuggestionUpdatedAt(iso: string | null): string | null {
  if (!iso) {
    return null
  }

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

const markdownComponents: Components = {
  p: ({ children }) => (
    <p className="mb-4 break-words text-base leading-relaxed text-zinc-700 last:mb-0 dark:text-zinc-300">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
      {children}
    </strong>
  ),
  em: ({ children }) => (
    <em className="italic">
      {children}
    </em>
  ),
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-1 pl-6 text-base leading-relaxed text-zinc-700 last:mb-0 dark:text-zinc-300">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-1 pl-6 text-base leading-relaxed text-zinc-700 last:mb-0 dark:text-zinc-300">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li>
      {children}
    </li>
  ),
  code: ({ children, className }) => (
    <code className={cn('break-all rounded bg-zinc-100 px-1.5 py-0.5 text-sm font-mono text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200', className)}>
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="mb-4 overflow-x-auto rounded-lg bg-zinc-900 p-4 text-sm last:mb-0 dark:bg-zinc-950">
      {children}
    </pre>
  ),
  hr: () => (
    <hr className="my-6 border-t border-zinc-200 dark:border-zinc-800" />
  ),
  h1: ({ children }) => (
    <h1 className="mb-4 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
      {children}
    </h3>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-4 border-l-4 border-zinc-300 pl-4 italic text-zinc-600 last:mb-0 dark:border-zinc-700 dark:text-zinc-400">
      {children}
    </blockquote>
  ),
}

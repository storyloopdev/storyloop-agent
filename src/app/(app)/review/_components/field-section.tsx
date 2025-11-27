import FieldPill from './field-pill'
import { Badge } from '@/components/badge'
import { cn } from '@shared/utils'
import type { ReviewCandidate } from '@shared/types'
import ReactMarkdown, { type Components, type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface FieldSectionProps {
  candidate: ReviewCandidate
  isLoadingNext?: boolean
}

export default function FieldSection({
  candidate,
  isLoadingNext = false,
}: FieldSectionProps) {
  const isAcceptanceCriteria = candidate.field === 'ACCEPTANCE_CRITERIA'
  const showActiveField = candidate.field !== 'TITLE'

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

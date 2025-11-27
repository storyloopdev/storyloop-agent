import FieldPill from './field-pill'
import { Badge } from '@/components/badge'
import { cn } from '@shared/utils'
import type { ReviewCandidate } from '@shared/types'
import ReactMarkdown, { type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { defaultMarkdownComponents } from '@/components/markdown-components'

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
            <Badge variant="outline" className="text-[10px] uppercase tracking-[0.3em] text-neutral-500">
              Suggestion
            </Badge>
          )}
        </div>
      </div>

      <div className="space-y-4">
        <h1 className="break-words text-xl font-medium leading-snug text-neutral-700 dark:text-neutral-100/80">
          {candidate.title}
        </h1>

        {showActiveField && (
          <div
            className={cn(
              isAcceptanceCriteria &&
                'rounded-xl border border-neutral-200 bg-neutral-50/70 p-6 dark:border-neutral-800 dark:bg-neutral-900/50',
            )}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm] as Options['remarkPlugins']}
              components={defaultMarkdownComponents}
            >
              {candidate.activeFieldValue}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </section>
  )
}

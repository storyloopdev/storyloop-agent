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
  // Show field content if there's any (Title fields might have content in fieldContent)
  const hasFieldContent = Boolean(candidate.activeFieldValue)

  return (
    <section className={cn('space-y-8 transition-opacity', isLoadingNext && 'opacity-60')}>
      {/* Meta row: field pill + suggestion badge */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <FieldPill label={candidate.fieldLabel || 'Review'} />
        {candidate.kind === 'AI_SUGGESTION' && (
          <Badge variant="outline" className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Suggestion
          </Badge>
        )}
      </div>

      {/* Title as secondary context */}
      <h1 className="break-words text-center text-base font-medium leading-relaxed text-muted-foreground">
        {candidate.title}
      </h1>

      {/* Hero: Field content - prominent, centered */}
      {hasFieldContent && (
        <div className="rounded-2xl border-0 bg-muted/50 p-8 shadow-inner md:p-10">
          <div className="prose prose-lg mx-auto max-w-none text-foreground">
            <ReactMarkdown
              remarkPlugins={[remarkGfm] as Options['remarkPlugins']}
              components={defaultMarkdownComponents}
            >
              {candidate.activeFieldValue}
            </ReactMarkdown>
          </div>
        </div>
      )}
    </section>
  )
}

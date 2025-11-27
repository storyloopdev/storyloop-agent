import FieldPill from './field-pill'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Badge } from '@/components/badge'
import { Separator } from '@/components/separator'
import { formatContextKey } from '@shared/format'
import { getMetadataField, getMetadataValue, resolveMetadataFieldId, type MetadataFieldId } from '@shared/metadata'
import type { ReviewCandidate } from '@shared/types'
import ReactMarkdown, { type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { compactMarkdownComponents } from '@/components/markdown-components'

interface ContextPanelProps {
  candidate: ReviewCandidate | null
  metadataFields?: MetadataFieldId[]
}

export default function ContextPanel({ candidate, metadataFields }: ContextPanelProps) {
  if (!candidate) {
    return (
      <Card className="border-border/40 bg-white/80 p-6 text-sm text-neutral-600 dark:bg-neutral-900/80 dark:text-neutral-300">
        <p>No additional context available.</p>
      </Card>
    )
  }

  const metadataFieldOrder =
    metadataFields && metadataFields.length > 0 ? metadataFields : null
  const metadataEntries = metadataFieldOrder
    ? metadataFieldOrder.map((fieldId) => ({
        key: fieldId,
        value: getMetadataValue(candidate.context as Record<string, unknown> | null, fieldId),
      }))
    : Object.entries(candidate.context ?? {}).map(([key, value]) => ({
        key,
        value,
      }))

  const hasMetadata = metadataFieldOrder ? metadataFieldOrder.length > 0 : metadataEntries.length > 0

  return (
    <Card className="border-border/40 bg-white/90 backdrop-blur dark:bg-neutral-900/90">
      <CardHeader className="space-y-3 pb-4">
        <CardTitle className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          Review context
        </CardTitle>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Everything you need to confirm the field reads clearly.
          </p>
          {candidate.kind === 'AI_SUGGESTION' && (
            <Badge variant="outline" className="text-[10px] uppercase tracking-[0.3em] text-neutral-500">
              Suggestion
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6 text-sm text-neutral-600 dark:text-neutral-300">
        <section className="space-y-2">
          <FieldPill field="TITLE" />
          <p className="break-words font-medium text-neutral-800 dark:text-neutral-100">{candidate.title}</p>
        </section>

        <Separator />

        <section className="space-y-2">
          <FieldPill field="DESCRIPTION" className="text-[10px]" />
          <ReactMarkdown
            remarkPlugins={[remarkGfm] as Options['remarkPlugins']}
            components={compactMarkdownComponents}
          >
            {candidate.description}
          </ReactMarkdown>
        </section>

        <Separator />

        <section className="space-y-2">
          <FieldPill field="ACCEPTANCE_CRITERIA" className="text-[10px]" />
          <ReactMarkdown
            remarkPlugins={[remarkGfm] as Options['remarkPlugins']}
            components={compactMarkdownComponents}
          >
            {candidate.acceptanceCriteria}
          </ReactMarkdown>
        </section>

        {hasMetadata && (
          <>
            <Separator />
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Metadata
              </h3>
              <dl className="space-y-2">
                {metadataEntries.map(({ key, value }) => (
                  <div key={key} className="flex items-start justify-between gap-4 text-xs">
                    <dt className="font-medium text-neutral-500 dark:text-neutral-400">
                      {formatMetadataLabel(key)}
                    </dt>
                    <dd className="text-right text-neutral-700 dark:text-neutral-200">
                      {formatMetadataValue(key, value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </>
        )}
      </CardContent>
    </Card>
  )
}

const metadataDateFormatter = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatMetadataLabel(key: MetadataFieldId | string): string {
  const resolvedId = resolveMetadataFieldId(key)
  if (resolvedId) {
    return getMetadataField(resolvedId).label
  }
  return formatContextKey(key)
}

function formatMetadataValue(key: MetadataFieldId | string, value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  const stringValue = String(value)

  const resolvedId = resolveMetadataFieldId(key)

  if (resolvedId) {
    switch (resolvedId) {
      case 'workItemId':
        return `#${stringValue}`
      case 'tags':
        return stringValue
      case 'changedDate':
      case 'createdDate': {
        const date = new Date(stringValue)
        if (!Number.isNaN(date.getTime())) {
          return metadataDateFormatter.format(date)
        }
        break
      }
      default:
        break
    }
  }

  return stringValue
}


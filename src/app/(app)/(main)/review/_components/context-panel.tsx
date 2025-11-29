import FieldPill from './field-pill'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import { Badge } from '@/components/badge'
import { Separator } from '@/components/separator'
import type { MetadataFieldConfig } from '@shared/metadata-fields'
import type { ReviewCandidate } from '@shared/types'

interface ContextPanelProps {
  candidate: ReviewCandidate | null
  metadataFields?: MetadataFieldConfig[]
}

export default function ContextPanel({ candidate, metadataFields }: ContextPanelProps) {
  if (!candidate) {
    return (
      <Card className="border-border/40 bg-white/80 p-6 text-sm text-neutral-600 dark:bg-neutral-900/80 dark:text-neutral-300">
        <p>No additional context available.</p>
      </Card>
    )
  }

  const context = candidate.context as Record<string, unknown> | null

  // Use configured metadata fields if available, otherwise show nothing
  const metadataEntries = metadataFields && metadataFields.length > 0
    ? metadataFields.map((field) => ({
        label: field.label,
        type: field.type,
        value: context?.[field.adoReferenceName] ?? null,
      }))
    : []

  const hasMetadata = metadataEntries.length > 0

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
          <FieldPill label="Title" />
          <p className="break-words font-medium text-neutral-800 dark:text-neutral-100">{candidate.title}</p>
        </section>

        {hasMetadata && (
          <>
            <Separator />
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Metadata
              </h3>
              <dl className="space-y-2">
                {metadataEntries.map(({ label, type, value }) => (
                  <div key={label} className="flex items-start justify-between gap-4 text-xs">
                    <dt className="font-medium text-neutral-500 dark:text-neutral-400">
                      {label}
                    </dt>
                    <dd className="text-right text-neutral-700 dark:text-neutral-200">
                      {formatMetadataValue(type, value)}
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

/**
 * Format a metadata value based on its ADO field type
 */
function formatMetadataValue(type: string, value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  const stringValue = String(value)

  switch (type.toLowerCase()) {
    case 'datetime': {
      const date = new Date(stringValue)
      if (!Number.isNaN(date.getTime())) {
        return metadataDateFormatter.format(date)
      }
      return stringValue
    }
    case 'integer':
    case 'double':
      // Format numbers with locale-aware formatting
      const num = Number(value)
      if (!Number.isNaN(num)) {
        return num.toLocaleString()
      }
      return stringValue
    case 'boolean':
      return value === true || value === 'true' ? 'Yes' : 'No'
    case 'identity':
      // Identity fields may contain complex objects with displayName
      if (typeof value === 'object' && value !== null) {
        const identityValue = value as { displayName?: string; uniqueName?: string }
        return identityValue.displayName || identityValue.uniqueName || stringValue
      }
      return stringValue
    default:
      return stringValue
  }
}


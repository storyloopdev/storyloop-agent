import FieldPill from './field-pill'
import { Badge } from '@/components/badge'
import { Separator } from '@/components/separator'
import type { MetadataFieldConfig } from '@shared/metadata-fields'
import type { ReviewCandidate } from '@shared/types'

interface ContextPanelContentProps {
  candidate: ReviewCandidate | null
  metadataFields?: MetadataFieldConfig[]
}

export function ContextPanelContent({ candidate, metadataFields }: ContextPanelContentProps) {
  if (!candidate) {
    return (
      <p className="text-sm text-muted-foreground">
        No additional context available.
      </p>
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
    <div className="space-y-6 text-sm">
      {/* Title section */}
      <section className="space-y-2">
        <div className="flex items-center gap-2">
          <FieldPill label="Title" />
          {candidate.kind === 'AI_SUGGESTION' && (
            <Badge variant="outline" className="text-[10px] uppercase tracking-[0.3em]">
              Suggestion
            </Badge>
          )}
        </div>
        <p className="break-words font-medium text-foreground">
          {candidate.title}
        </p>
      </section>

      {/* Metadata section */}
      {hasMetadata && (
        <>
          <Separator />
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Metadata
            </h3>
            <dl className="space-y-2">
              {metadataEntries.map(({ label, type, value }) => (
                <div key={label} className="flex items-start justify-between gap-4 text-xs">
                  <dt className="font-medium text-muted-foreground">
                    {label}
                  </dt>
                  <dd className="text-right text-foreground">
                    {formatMetadataValue(type, value)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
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

  switch (type.toLowerCase()) {
    case 'datetime': {
      const stringValue = String(value)
      const date = new Date(stringValue)
      if (!Number.isNaN(date.getTime())) {
        return metadataDateFormatter.format(date)
      }
      return stringValue
    }
    case 'integer':
    case 'double': {
      const num = Number(value)
      if (!Number.isNaN(num)) {
        return num.toLocaleString()
      }
      return String(value)
    }
    case 'boolean':
      return value === true || value === 'true' ? 'Yes' : 'No'
    case 'identity':
      // Identity fields contain complex objects with displayName
      if (typeof value === 'object' && value !== null) {
        const identityValue = value as { displayName?: string; uniqueName?: string }
        return identityValue.displayName || identityValue.uniqueName || 'Unknown'
      }
      return String(value)
    default:
      return String(value)
  }
}

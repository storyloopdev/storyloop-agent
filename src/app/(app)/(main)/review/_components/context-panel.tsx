import { Badge } from '@/components/badge'
import type { MetadataFieldConfig } from '@shared/metadata-fields'
import type { ReviewCandidate } from '@shared/types'

interface ContextPanelProps {
  candidate: ReviewCandidate | null
  metadataFields?: MetadataFieldConfig[]
}

export default function ContextPanel({ candidate, metadataFields }: ContextPanelProps) {
  if (!candidate) {
    return (
      <div className="text-sm text-muted-foreground">
        <p>No additional context available.</p>
      </div>
    )
  }

  const context = candidate.context as Record<string, unknown> | null

  // Use configured metadata fields if available, otherwise show nothing
  const metadataEntries = metadataFields && metadataFields.length > 0
    ? metadataFields.map((field) => ({
        label: field.label,
        type: field.type,
        adoReferenceName: field.adoReferenceName,
        value: context?.[field.adoReferenceName] ?? null,
      }))
    : []

  const hasMetadata = metadataEntries.length > 0

  return (
    <div className="space-y-5">
      {/* AI Suggestion badge (if applicable) */}
      {candidate.kind === 'AI_SUGGESTION' && (
        <Badge variant="outline" className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          Suggestion
        </Badge>
      )}

      {/* Metadata list - no header, Linear-style */}
      {hasMetadata ? (
        <dl className="space-y-5">
          {metadataEntries.map(({ label, type, adoReferenceName, value }) => (
            <div key={label} className="space-y-1">
              <dt className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
                {label}
              </dt>
              <dd className="text-sm text-foreground leading-relaxed">
                {formatMetadataValue(type, value, adoReferenceName)}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-muted-foreground/60">
          No metadata fields configured.
        </p>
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
function formatMetadataValue(type: string, value: unknown, adoReferenceName: string): string {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  // Handle objects first (regardless of declared type) to avoid [object Object]
  if (typeof value === 'object' && value !== null) {
    const obj = value as Record<string, unknown>
    // Try common ADO identity field patterns
    if (obj.displayName && typeof obj.displayName === 'string') {
      return obj.displayName
    }
    if (obj.uniqueName && typeof obj.uniqueName === 'string') {
      return obj.uniqueName
    }
    if (obj.name && typeof obj.name === 'string') {
      return obj.name
    }
    // Fallback: try to extract first string property or return JSON
    const firstStringValue = Object.values(obj).find(v => typeof v === 'string')
    if (firstStringValue) {
      return firstStringValue as string
    }
    return '-'
  }

  // Check if this is an ID field (should not have locale formatting)
  const isIdField = adoReferenceName === 'System.Id' ||
                    adoReferenceName.endsWith('.Id') ||
                    adoReferenceName.toLowerCase().includes('workitemid')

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
        // Don't apply locale formatting to IDs
        return isIdField ? String(num) : num.toLocaleString()
      }
      return String(value)
    }
    case 'boolean':
      return value === true || value === 'true' ? 'Yes' : 'No'
    default:
      return String(value)
  }
}

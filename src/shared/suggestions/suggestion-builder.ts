import { randomUUID } from 'crypto'

import type { SuggestionReport } from '../types'

type FieldType = 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA'

/**
 * Build suggested fields based on suggestion report
 */
export function buildSuggestionFields(candidate: any, suggestionReport: SuggestionReport) {
  const improvements = suggestionReport.suggestedImprovements
  const field = candidate.field as FieldType

  switch (field) {
    case 'TITLE': {
      const title = normalizeSuggestion(improvements.title)
      if (!title) return null
      return {
        title,
        description: candidate.description || '',
        acceptanceCriteria: candidate.acceptance_criteria || '',
      }
    }
    case 'DESCRIPTION': {
      const description = normalizeSuggestion(improvements.description)
      if (!description) return null
      return {
        title: candidate.title || '',
        description,
        acceptanceCriteria: candidate.acceptance_criteria || '',
      }
    }
    case 'ACCEPTANCE_CRITERIA': {
      const acceptanceCriteria = buildAcceptanceCriteria(improvements.acceptanceCriteria)
      if (!acceptanceCriteria) return null
      return {
        title: candidate.title || '',
        description: candidate.description || '',
        acceptanceCriteria,
      }
    }
    default:
      return null
  }
}

export function normalizeSuggestion(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function buildAcceptanceCriteria(value: unknown): string | null {
  if (!Array.isArray(value)) return null

  const items = value
    .map((item) => (typeof item === 'string' ? item.trim() : null))
    .filter((item): item is string => Boolean(item))

  if (items.length === 0) return null

  return items.map((item) => `- ${item}`).join('\n')
}

export function buildSuggestionSlug(baseSlug: string): string {
  const suffix = randomUUID().replace(/-/g, '').slice(0, 12)
  return `suggestion-${baseSlug}-${suffix}`
}

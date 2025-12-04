import { createSupabaseAdminClient } from '@/lib/supabase/server'
import type { FieldType } from '@/lib/db/queries/analytics'
import type { PatternClassification, SuggestionReport } from '@shared/types'

/**
 * Pattern types for quality issues
 */
export type PatternType =
  | 'VAGUE_LANGUAGE'
  | 'MISSING_CONTEXT'
  | 'TOO_BROAD'
  | 'UNTESTABLE'
  | 'IMPLEMENTATION_DETAIL'
  | 'MISSING_ACCEPTANCE_CRITERIA'
  | 'LOW_READABILITY'

/**
 * Pattern detection result
 */
export interface DetectedPattern {
  type: PatternType
  confidence: number // 0-1
  matches: string[] // Specific text that triggered detection
  fieldType: FieldType
}

/**
 * Convert LLM pattern classifications to DetectedPattern format
 */
function fromLLMClassification(classification: PatternClassification): DetectedPattern {
  return {
    type: classification.type as PatternType,
    confidence: classification.confidence,
    matches: classification.evidence,
    fieldType: classification.fieldType as FieldType,
  }
}

/**
 * Vague terms that often indicate poor quality requirements
 */
const VAGUE_TERMS = [
  'soon',
  'fast',
  'quick',
  'many',
  'several',
  'various',
  'some',
  'good',
  'better',
  'improve',
  'enhance',
  'optimize',
  'efficient',
  'appropriate',
  'adequate',
  'reasonable',
  'significant',
  'relevant',
  'properly',
  'correctly',
  'easily',
  'simply',
  'user-friendly',
  'intuitive',
  'seamless',
  'robust',
  'scalable',
  'flexible',
  'etc',
  'and so on',
  'as needed',
  'if necessary',
  'when required',
  'as appropriate',
]

/**
 * Implementation-focused terms that shouldn't be in requirements
 */
const IMPLEMENTATION_TERMS = [
  'sql',
  'api call',
  'database',
  'endpoint',
  'function',
  'method',
  'class',
  'component',
  'module',
  'service',
  'controller',
  'repository',
  'query',
  'index',
  'cache',
  'json',
  'xml',
  'http',
  'rest',
  'graphql',
  'react',
  'angular',
  'vue',
  'node',
  'python',
  'typescript',
  'javascript',
]

/**
 * Patterns that indicate missing acceptance criteria
 */
const MISSING_AC_INDICATORS = [
  'tbd',
  'to be determined',
  'to be defined',
  'n/a',
  'not applicable',
  'see above',
  'same as',
  'refer to',
  'as discussed',
  'will be added',
  'pending',
]

/**
 * Service for detecting quality patterns in work item content
 */
export class QualityPatternService {
  /**
   * Get patterns from suggestion report (NLP-based) or fall back to rule-based detection
   * Prefers LLM patterns when available as they have better contextual understanding
   */
  getPatternsFromReport(
    suggestionReport: SuggestionReport | null | undefined,
    content: string,
    fieldType: FieldType
  ): DetectedPattern[] {
    // Prefer NLP-based patterns from the LLM when available
    if (suggestionReport?.patternClassifications?.length) {
      return suggestionReport.patternClassifications.map(fromLLMClassification)
    }

    // Fall back to rule-based detection for candidates without LLM analysis
    return this.analyzeContent(content, fieldType)
  }

  /**
   * Analyze content and detect quality patterns (rule-based fallback)
   */
  analyzeContent(
    content: string,
    fieldType: FieldType
  ): DetectedPattern[] {
    const patterns: DetectedPattern[] = []
    const lowerContent = content.toLowerCase()

    // Check for vague language
    const vagueMatches = this.detectVagueTerms(lowerContent)
    if (vagueMatches.length > 0) {
      patterns.push({
        type: 'VAGUE_LANGUAGE',
        confidence: Math.min(vagueMatches.length * 0.2, 0.9),
        matches: vagueMatches,
        fieldType,
      })
    }

    // Check for implementation details
    const implMatches = this.detectImplementationTerms(lowerContent)
    if (implMatches.length > 0) {
      patterns.push({
        type: 'IMPLEMENTATION_DETAIL',
        confidence: Math.min(implMatches.length * 0.25, 0.9),
        matches: implMatches,
        fieldType,
      })
    }

    // Check for missing context (very short content)
    if (content.length < 20) {
      patterns.push({
        type: 'MISSING_CONTEXT',
        confidence: 0.8,
        matches: ['Content is very short'],
        fieldType,
      })
    }

    // Check for missing acceptance criteria indicators
    if (fieldType === 'ACCEPTANCE_CRITERIA') {
      const missingAcMatches = this.detectMissingAcIndicators(lowerContent)
      if (missingAcMatches.length > 0) {
        patterns.push({
          type: 'MISSING_ACCEPTANCE_CRITERIA',
          confidence: 0.9,
          matches: missingAcMatches,
          fieldType,
        })
      }

      // Check if AC is testable (should have verifiable statements)
      if (!this.hasTestableStatements(content)) {
        patterns.push({
          type: 'UNTESTABLE',
          confidence: 0.6,
          matches: ['No clear testable conditions found'],
          fieldType,
        })
      }
    }

    // Check for scope issues (too broad)
    if (this.isTooBoard(content)) {
      patterns.push({
        type: 'TOO_BROAD',
        confidence: 0.7,
        matches: ['Content suggests multiple features or unclear scope'],
        fieldType,
      })
    }

    // Check readability
    const readabilityScore = this.calculateReadability(content)
    if (readabilityScore < 30) {
      patterns.push({
        type: 'LOW_READABILITY',
        confidence: 0.6,
        matches: [`Flesch-Kincaid score: ${readabilityScore.toFixed(1)}`],
        fieldType,
      })
    }

    return patterns
  }

  /**
   * Detect vague terms in content
   */
  private detectVagueTerms(content: string): string[] {
    const matches: string[] = []
    for (const term of VAGUE_TERMS) {
      // Word boundary check to avoid partial matches
      const regex = new RegExp(`\\b${term}\\b`, 'gi')
      if (regex.test(content)) {
        matches.push(term)
      }
    }
    return matches
  }

  /**
   * Detect implementation-specific terms
   */
  private detectImplementationTerms(content: string): string[] {
    const matches: string[] = []
    for (const term of IMPLEMENTATION_TERMS) {
      const regex = new RegExp(`\\b${term}\\b`, 'gi')
      if (regex.test(content)) {
        matches.push(term)
      }
    }
    return matches
  }

  /**
   * Detect indicators of missing acceptance criteria
   */
  private detectMissingAcIndicators(content: string): string[] {
    const matches: string[] = []
    for (const indicator of MISSING_AC_INDICATORS) {
      if (content.includes(indicator)) {
        matches.push(indicator)
      }
    }
    return matches
  }

  /**
   * Check if content has testable statements
   * Looks for Given/When/Then patterns or clear conditions
   */
  private hasTestableStatements(content: string): boolean {
    const testablePatterns = [
      /given\s+.+/i,
      /when\s+.+/i,
      /then\s+.+/i,
      /should\s+.+/i,
      /must\s+.+/i,
      /verify\s+.+/i,
      /confirm\s+.+/i,
      /ensure\s+.+/i,
      /check\s+.+/i,
      /\d+\s*(seconds?|minutes?|hours?|days?|%|percent)/i, // Measurable criteria
    ]

    return testablePatterns.some(pattern => pattern.test(content))
  }

  /**
   * Check if content suggests multiple features (too broad)
   */
  private isTooBoard(content: string): boolean {
    // Count "and" conjunctions suggesting multiple items
    const andCount = (content.match(/\band\b/gi) || []).length

    // Count separate sentences (rough proxy for multiple requirements)
    const sentenceCount = content.split(/[.!?]+/).filter(s => s.trim().length > 10).length

    // Multiple bullet points or numbered items
    const listItemCount = (content.match(/^[\s]*[-•*\d.]+\s/gm) || []).length

    return andCount > 3 || sentenceCount > 5 || listItemCount > 5
  }

  /**
   * Calculate Flesch-Kincaid readability score
   * Higher scores = easier to read (60-70 is ideal for requirements)
   */
  private calculateReadability(content: string): number {
    const words = content.split(/\s+/).filter(w => w.length > 0)
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0)
    const syllables = words.reduce((sum, word) => sum + this.countSyllables(word), 0)

    if (words.length === 0 || sentences.length === 0) {
      return 100 // Empty or very short content
    }

    const avgWordsPerSentence = words.length / sentences.length
    const avgSyllablesPerWord = syllables / words.length

    // Flesch Reading Ease formula
    return 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord)
  }

  /**
   * Count syllables in a word (approximate)
   */
  private countSyllables(word: string): number {
    word = word.toLowerCase()
    if (word.length <= 3) return 1

    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
    word = word.replace(/^y/, '')
    const matches = word.match(/[aeiouy]{1,2}/g)

    return matches ? matches.length : 1
  }

  /**
   * Analyze a batch of rejected candidates and update pattern statistics
   */
  async analyzeRejectedCandidates(
    workspaceId: string,
    options: { limit?: number; since?: Date } = {}
  ): Promise<{ analyzed: number; patternsFound: number }> {
    const { limit = 100, since } = options
    const supabase = createSupabaseAdminClient()

    // Get rejected candidates
    let query = supabase
      .from('candidates')
      .select(`
        id,
        field,
        title,
        description,
        acceptance_criteria
      `)
      .eq('workspace_id', workspaceId)
      .eq('status', 'NEEDS_REVISION')
      .limit(limit)

    if (since) {
      query = query.gte('updated_at', since.toISOString())
    }

    const { data: candidates, error } = await query

    if (error) {
      throw new Error(`Failed to fetch rejected candidates: ${error.message}`)
    }

    let patternsFound = 0

    // Analyze each candidate
    for (const candidate of candidates || []) {
      const content = this.getFieldContent(candidate)
      if (!content) continue

      const patterns = this.analyzeContent(content, candidate.field as FieldType)
      patternsFound += patterns.length

      // Update pattern statistics in database
      for (const pattern of patterns) {
        await this.recordPattern(workspaceId, pattern, candidate.id)
      }
    }

    return {
      analyzed: candidates?.length || 0,
      patternsFound,
    }
  }

  /**
   * Get the relevant content based on field type
   */
  private getFieldContent(candidate: {
    field: string
    title: string | null
    description: string | null
    acceptance_criteria: string | null
  }): string | null {
    switch (candidate.field) {
      case 'TITLE':
        return candidate.title
      case 'DESCRIPTION':
        return candidate.description
      case 'ACCEPTANCE_CRITERIA':
        return candidate.acceptance_criteria
      default:
        return null
    }
  }

  /**
   * Record a detected pattern in the database
   */
  private async recordPattern(
    workspaceId: string,
    pattern: DetectedPattern,
    candidateId: string
  ): Promise<void> {
    const supabase = createSupabaseAdminClient()

    // Check if pattern already exists
    const { data: existing } = await supabase
      .from('quality_patterns')
      .select('id, occurrence_count, example_candidate_ids, field_distribution')
      .eq('workspace_id', workspaceId)
      .eq('pattern_type', pattern.type)
      .single()

    if (existing) {
      // Update existing pattern
      const exampleIds = existing.example_candidate_ids || []
      if (!exampleIds.includes(candidateId) && exampleIds.length < 10) {
        exampleIds.push(candidateId)
      }

      const fieldDist = (existing.field_distribution || {}) as Record<string, number>
      fieldDist[pattern.fieldType] = (fieldDist[pattern.fieldType] || 0) + 1

      await supabase
        .from('quality_patterns')
        .update({
          occurrence_count: existing.occurrence_count + 1,
          last_seen_at: new Date().toISOString(),
          example_candidate_ids: exampleIds,
          field_distribution: fieldDist,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
    } else {
      // Create new pattern
      const patternInfo = this.getPatternInfo(pattern.type)

      await supabase
        .from('quality_patterns')
        .insert({
          workspace_id: workspaceId,
          pattern_type: pattern.type,
          pattern_name: patternInfo.name,
          description: patternInfo.description,
          occurrence_count: 1,
          last_seen_at: new Date().toISOString(),
          example_candidate_ids: [candidateId],
          field_distribution: { [pattern.fieldType]: 1 },
          guidance_text: patternInfo.guidance,
        })
    }
  }

  /**
   * Get display info for a pattern type
   */
  private getPatternInfo(type: PatternType): {
    name: string
    description: string
    guidance: string
  } {
    const info: Record<PatternType, { name: string; description: string; guidance: string }> = {
      VAGUE_LANGUAGE: {
        name: 'Vague Language',
        description: 'Content uses imprecise terms that lack measurable criteria',
        guidance: 'Replace vague terms like "improve", "fast", "better" with specific, measurable criteria. For example, instead of "fast response time", say "response time under 200ms".',
      },
      MISSING_CONTEXT: {
        name: 'Missing Context',
        description: 'Content is too brief to understand the requirement',
        guidance: 'Provide more context about the problem being solved, who it affects, and why it matters. Include background information and expected outcomes.',
      },
      TOO_BROAD: {
        name: 'Scope Too Broad',
        description: 'Content describes multiple features or an unclear scope',
        guidance: 'Break down large requirements into smaller, focused user stories. Each story should deliver a single piece of value that can be completed in one sprint.',
      },
      UNTESTABLE: {
        name: 'Untestable Criteria',
        description: 'Acceptance criteria cannot be objectively verified',
        guidance: 'Use the Given/When/Then format or include specific conditions that can be checked. Include edge cases and specify what "done" looks like.',
      },
      IMPLEMENTATION_DETAIL: {
        name: 'Implementation Detail',
        description: 'Content specifies technical implementation rather than business need',
        guidance: 'Focus on the "what" and "why", not the "how". Requirements should describe business value, not technical solutions. Let the development team decide implementation.',
      },
      MISSING_ACCEPTANCE_CRITERIA: {
        name: 'Missing Acceptance Criteria',
        description: 'No clear acceptance criteria defined',
        guidance: 'Add specific, testable acceptance criteria. Each criterion should be independently verifiable and cover both happy path and edge cases.',
      },
      LOW_READABILITY: {
        name: 'Low Readability',
        description: 'Content is difficult to understand due to complex language',
        guidance: 'Use shorter sentences and simpler words. Aim for a reading level that all stakeholders can understand. Avoid jargon unless necessary.',
      },
    }

    return info[type]
  }

  /**
   * Get guidance for detected patterns
   */
  getGuidanceForPatterns(patterns: DetectedPattern[]): string[] {
    return patterns.map(p => this.getPatternInfo(p.type).guidance)
  }
}

// Export singleton instance
export const qualityPatternService = new QualityPatternService()

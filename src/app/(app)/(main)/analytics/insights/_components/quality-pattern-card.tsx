import { Lightbulb } from 'lucide-react'
import { Badge } from '@/components/badge'
import { Text } from '@/components/typography'
import { Inline } from '@/components/layout'
import type { QualityPattern } from '@/lib/db/queries/analytics'
import { cn } from '@shared/utils'

/**
 * Pattern type to border color mapping
 */
const PATTERN_BORDER_COLORS: Record<string, string> = {
  VAGUE_LANGUAGE: 'border-l-amber-400',
  MISSING_CONTEXT: 'border-l-orange-400',
  TOO_BROAD: 'border-l-red-400',
  UNTESTABLE: 'border-l-purple-400',
  IMPLEMENTATION_DETAIL: 'border-l-blue-400',
  MISSING_ACCEPTANCE_CRITERIA: 'border-l-pink-400',
  LOW_READABILITY: 'border-l-cyan-400',
}

interface QualityPatternCardProps {
  pattern: QualityPattern
}

/**
 * QualityPatternCard - Minimal list item for quality patterns
 *
 * Clean design with:
 * - Color-coded left border by pattern type
 * - Pattern name + occurrence count
 * - Description
 * - Guidance with lightbulb icon (if available)
 */
export function QualityPatternCard({ pattern }: QualityPatternCardProps) {
  const borderColor = PATTERN_BORDER_COLORS[pattern.pattern_type] || 'border-l-gray-300'

  return (
    <div className={cn('border-l-2 pl-4 py-4 border-b border-border/50 last:border-b-0', borderColor)}>
      <Inline justify="between" align="start" gap={4}>
        <Text variant="strong">{pattern.pattern_name}</Text>
        <Badge variant="secondary" className="tabular-nums shrink-0">
          {pattern.occurrence_count}
        </Badge>
      </Inline>

      <Text variant="muted" className="mt-1">
        {pattern.description}
      </Text>

      {pattern.guidance_text && (
        <div className="mt-3 flex items-start gap-2">
          <Lightbulb className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <Text variant="help" className="text-amber-700">
            {pattern.guidance_text}
          </Text>
        </div>
      )}
    </div>
  )
}

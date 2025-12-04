import { Lightbulb } from 'lucide-react'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'
import { InfoBox } from '@/components/info-box'
import { QualityPatternCard } from './quality-pattern-card'
import type { QualityPattern } from '@/lib/db/queries/analytics'

interface PatternListProps {
  patterns: QualityPattern[]
}

/**
 * PatternList - Server Component
 *
 * Renders the list of detected quality patterns.
 * Empty state shown when no patterns exist.
 */
export function PatternList({ patterns }: PatternListProps) {
  if (patterns.length === 0) {
    return (
      <InfoBox
        variant="muted"
        icon={Lightbulb}
        title="No patterns detected"
      >
        Run an analysis to identify quality issues in your work items.
        Patterns are detected from items that were rejected during review.
      </InfoBox>
    )
  }

  return (
    <Stack gap={0}>
      {patterns.map((pattern) => (
        <QualityPatternCard key={pattern.id} pattern={pattern} />
      ))}
    </Stack>
  )
}

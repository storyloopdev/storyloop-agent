import { Lightbulb } from 'lucide-react'
import { Stack } from '@/components/layout'
import { EmptyState } from '@/components/empty-state'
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
      <EmptyState
        icon={<Lightbulb />}
        title="No patterns detected yet"
        description="Quality patterns are detected automatically when work items are reviewed. As your team reviews more items, patterns will appear here."
      />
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

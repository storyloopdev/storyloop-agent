import { requireAuth } from '@/lib/auth/guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { getTopQualityPatterns } from '@/lib/db/queries/analytics'
import { Stack } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { PatternList } from './_components/pattern-list'

export const metadata = {
  title: 'Insights | Analytics',
  description: 'Quality patterns detected from review activity',
}

export default async function InsightsPage() {
  await requireAuth()
  const workspaceId = await getCurrentWorkspaceId()

  if (!workspaceId) {
    return (
      <Stack maxWidth="large">
        <Text variant="muted">No workspace selected</Text>
      </Stack>
    )
  }

  // Fetch detected patterns
  const patterns = await getTopQualityPatterns(workspaceId, 10)

  return (
    <Stack gap={6} maxWidth="large">
      {/* Header */}
      <Stack gap={1}>
        <Heading level="page">Insights</Heading>
        <Text variant="muted">Quality patterns detected from review activity</Text>
      </Stack>

      {/* Pattern list */}
      <PatternList patterns={patterns} />
    </Stack>
  )
}

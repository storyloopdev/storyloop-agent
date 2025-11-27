import { Card, CardContent } from '@/components/card'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'
import { Stack } from '@/components/layout'

export function ReviewEmptyState() {
  return (
    <div className="flex w-full flex-1 justify-center">
      <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
        <CardContent className="p-8">
          <Stack gap={6} align="center">
            <Heading level="section" className="text-center">
              Everything&apos;s up to date
            </Heading>
            <Text variant="muted" className="text-center">
              There isn&apos;t anything left to review right now. Check back soon.
            </Text>
          </Stack>
        </CardContent>
      </Card>
    </div>
  )
}

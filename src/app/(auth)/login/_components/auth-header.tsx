import { Stack } from '@/components/layout'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'

export function AuthHeader() {
  return (
    <Stack gap={2} align="center">
      <Heading level="page" className="text-5xl">
        Storyloop
      </Heading>
      <Text variant="secondary">
        Work item micro-validation platform
      </Text>
    </Stack>
  )
}

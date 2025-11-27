import { Card, CardContent } from '@/components/card'
import { Stack } from '@/components/layout'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'

interface AuthCardProps {
  children: React.ReactNode
}

export function AuthCard({ children }: AuthCardProps) {
  return (
    <Card>
      <CardContent className="p-8">
        <Stack gap={6}>
          <Stack gap={1} align="center">
            <Heading level="section">Welcome back</Heading>
            <Text variant="secondary">Sign in to continue to your workspace</Text>
          </Stack>
          {children}
        </Stack>
      </CardContent>
    </Card>
  )
}

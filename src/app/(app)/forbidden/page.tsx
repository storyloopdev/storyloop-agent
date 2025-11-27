import Link from 'next/link'
import { ShieldXIcon } from 'lucide-react'
import { CenteredLayout, Stack, Inline, Divider } from '@/components/layout'
import { Button } from '@/components/button'
import { IconCircle } from '@/components/icon-circle'
import { Heading, Text } from '@/components/typography'
import { BackButton } from './_components/back-button'

export default function ForbiddenPage() {
  return (
    <CenteredLayout maxWidth="md" background="muted">
      <Stack gap={6} align="center">
        <IconCircle icon={ShieldXIcon} variant="error" size="xl" />

        <Stack gap={2} align="center">
          <Heading level="page">403</Heading>
          <Heading level="section">Access Denied</Heading>
        </Stack>

        <Text variant="secondary" align="center">
          You don&apos;t have permission to access this resource.
        </Text>

        <Inline gap={3} wrap justify="center">
          <Button asChild variant="default">
            <Link href="/">Go Home</Link>
          </Button>
          <BackButton />
        </Inline>

        <Divider spacing="md" />

        <Text variant="help" align="center">
          If you believe you should have access, contact your workspace administrator.
        </Text>
      </Stack>
    </CenteredLayout>
  )
}

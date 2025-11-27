'use client'

import Link from 'next/link'
import { ShieldXIcon } from 'lucide-react'
import { Button } from '@/components/button'
import { IconCircle } from '@/components/icon-circle'
import { Heading, Text } from '@/components/typography'

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-neutral-50 px-4">
      <div className="mx-auto max-w-md text-center space-y-6">
        <IconCircle icon={ShieldXIcon} variant="error" size="xl" className="mx-auto" />

        <div className="space-y-2">
          <Heading level="page" className="text-4xl font-bold">403</Heading>
          <Heading level="section" className="text-neutral-700">Access Denied</Heading>
        </div>

        <Text variant="secondary">
          You don't have permission to access this resource.
        </Text>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <Button asChild variant="default">
            <Link href="/">Go Home</Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => window.history.back()}
            type="button"
          >
            Go Back
          </Button>
        </div>

        <Text variant="help" className="pt-4 border-t border-neutral-200">
          If you believe you should have access, contact your workspace administrator.
        </Text>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { ShieldXIcon } from 'lucide-react'
import { Button } from '@/components/button'

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-neutral-50 px-4">
      <div className="mx-auto max-w-md text-center space-y-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <ShieldXIcon className="h-8 w-8 text-red-600" />
        </div>

        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-neutral-900">403</h1>
          <h2 className="text-xl font-semibold text-neutral-700">Access Denied</h2>
        </div>

        <p className="text-neutral-600 text-sm">
          You don't have permission to access this resource.
        </p>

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

        <p className="text-xs text-neutral-500 pt-4 border-t border-neutral-200">
          If you believe you should have access, contact your organization administrator.
        </p>
      </div>
    </div>
  )
}

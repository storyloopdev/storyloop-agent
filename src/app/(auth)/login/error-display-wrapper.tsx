'use client'

import { Suspense } from 'react'
import { AuthErrorDisplay } from '@/components/auth-error-display'

export function ErrorDisplayWrapper() {
  return (
    <Suspense fallback={null}>
      <AuthErrorDisplay />
    </Suspense>
  )
}

/**
 * AuthErrorBoundary - Client Component
 *
 * Provides a Suspense boundary for auth error display.
 * Wraps the client-side error display component to handle async rendering.
 *
 * Must be client because:
 * - Uses Suspense for client-side error handling
 * - Child component uses useSearchParams hook
 */

'use client'

import { Suspense } from 'react'
import { AuthErrorDisplay } from './_components/auth-error-display'

export function AuthErrorBoundary() {
  return (
    <Suspense fallback={null}>
      <AuthErrorDisplay />
    </Suspense>
  )
}

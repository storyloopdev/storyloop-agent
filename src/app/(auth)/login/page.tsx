import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'

import LoginWrapper from './login-wrapper'
import { OAuthButtons } from './oauth-buttons'
import { ErrorDisplayWrapper } from './error-display-wrapper'

export default async function LoginPage() {
  // Check if already logged in
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-zinc-900 mb-2">adno</h1>
          <p className="text-sm text-zinc-600">
            Multi-tenant clarity review platform
          </p>
        </div>

        {/* Error Display */}
        <ErrorDisplayWrapper />

        {/* OAuth Buttons */}
        <OAuthButtons />

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-zinc-100 px-2 text-zinc-500">Or continue with email</span>
          </div>
        </div>

        {/* Email/Password Form */}
        <LoginWrapper />
      </div>
    </div>
  )
}

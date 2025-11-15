import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { OAuthButtons } from './oauth-buttons'
import { ErrorDisplayWrapper } from './error-display-wrapper'
import { Shield, Lock, Users } from 'lucide-react'

export default async function LoginPage() {
  // Check if already logged in
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/review')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-50 to-zinc-100 p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-5xl font-bold text-zinc-900">adno</h1>
          <p className="text-base text-zinc-600">
            Multi-tenant clarity review platform
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-lg shadow-sm border border-zinc-200 p-8 space-y-6">
          {/* Welcome Message */}
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold text-zinc-900">Welcome back</h2>
            <p className="text-sm text-zinc-600">Sign in to continue to your workspace</p>
          </div>

          {/* Error Display */}
          <ErrorDisplayWrapper />

          {/* OAuth Buttons - Primary Action */}
          <OAuthButtons />

          {/* Trust Indicators */}
          <div className="pt-4 border-t border-zinc-100">
            <div className="flex items-center justify-center gap-6 text-xs text-zinc-500">
              <div className="flex items-center gap-1">
                <Shield className="h-3 w-3" />
                <span>Secure</span>
              </div>
              <div className="flex items-center gap-1">
                <Lock className="h-3 w-3" />
                <span>Enterprise SSO</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span>Team Ready</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Links */}
        <div className="text-center text-xs text-zinc-500">
          <p>By signing in, you agree to our terms of service</p>
        </div>
      </div>
    </div>
  )
}

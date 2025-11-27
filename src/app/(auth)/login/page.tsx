import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { CenteredLayout, Stack } from '@/components/layout'
import { OAuthButtons } from './oauth-buttons'
import { AuthErrorBoundary } from './auth-error-boundary'
import { AuthHeader } from './_components/auth-header'
import { AuthCard } from './_components/auth-card'
import { TrustIndicators } from './_components/trust-indicators'
import { AuthFooter } from './_components/auth-footer'

export default async function LoginPage() {
  // Check if already logged in
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect('/review')
  }

  return (
    <CenteredLayout maxWidth="md" background="muted">
      <Stack gap={8}>
        <AuthHeader />
        <AuthCard>
          <AuthErrorBoundary />
          <OAuthButtons />
          <TrustIndicators />
        </AuthCard>
        <AuthFooter />
      </Stack>
    </CenteredLayout>
  )
}

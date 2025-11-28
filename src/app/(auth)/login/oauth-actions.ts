'use server'

import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { headers } from 'next/headers'
import { buildOAuthErrorRedirect } from '@shared/errors'

export async function signInWithGitHub() {
  const supabase = await createServerSupabaseClient()
  const headersList = await headers()
  const origin = headersList.get('origin') || 'http://localhost:3000'

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  })

  if (error) {
    // Redirect with error code instead of throwing raw error
    redirect(buildOAuthErrorRedirect('/login', error))
  }

  if (data?.url) {
    redirect(data.url)
  }
}

export async function signInWithMicrosoft() {
  const supabase = await createServerSupabaseClient()
  const headersList = await headers()
  const origin = headersList.get('origin') || 'http://localhost:3000'

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      redirectTo: `${origin}/auth/callback`,
      scopes: 'email openid profile',
    },
  })

  if (error) {
    // Redirect with error code instead of throwing raw error
    redirect(buildOAuthErrorRedirect('/login', error))
  }

  if (data?.url) {
    redirect(data.url)
  }
}
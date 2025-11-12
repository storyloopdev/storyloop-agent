import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { listUserOrganizations } from '@/lib/db/queries/organizations'

/**
 * Auth callback handler for Supabase OAuth
 * Exchanges the code from the URL for a session
 * Redirects to profile completion if user metadata is incomplete
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
          set(name: string, value: string, options: any) {
            cookieStore.set(name, value, options)
          },
          remove(name: string, options: any) {
            cookieStore.set(name, '', options)
          },
        },
      }
    )

    // Exchange code for session
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      console.error('OAuth callback error:', error)
      return NextResponse.redirect(new URL('/login?error=auth_failed', requestUrl.origin))
    }

    // Get user to check if profile is complete
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.redirect(new URL('/login?error=no_user', requestUrl.origin))
    }

    // Check if profile is complete (has username and name)
    const metadata = user.user_metadata
    if (!metadata?.username || !metadata?.name) {
      // Redirect to profile completion
      return NextResponse.redirect(new URL('/auth/complete-profile', requestUrl.origin))
    }

    // Check if user has an organization
    const userOrgs = await listUserOrganizations(user.id)
    if (userOrgs.length === 0) {
      // No organization - redirect to profile completion to auto-assign
      return NextResponse.redirect(new URL('/auth/complete-profile', requestUrl.origin))
    }
  }

  // Profile is complete or no code, redirect to app
  return NextResponse.redirect(new URL('/review', request.url))
}

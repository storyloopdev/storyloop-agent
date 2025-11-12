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
  const error = requestUrl.searchParams.get('error')
  const errorDescription = requestUrl.searchParams.get('error_description')

  // Handle OAuth provider errors/rejections
  if (error) {
    console.error('OAuth provider error:', { error, errorDescription })

    // Map provider errors to user-friendly error codes
    // Note: Hash fragment details are handled client-side in AuthErrorDisplay component
    const errorCode = error === 'access_denied' ? 'user_cancelled' : 'oauth_error'
    const errorParams = new URLSearchParams({ error: errorCode })

    return NextResponse.redirect(new URL(`/login?${errorParams}`, requestUrl.origin))
  }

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
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError) {
      console.error('OAuth code exchange error:', exchangeError)

      // Specific error mapping for better user feedback
      let errorCode = 'auth_failed'
      const errorMessage = exchangeError.message?.toLowerCase() || ''
      
      if (errorMessage.includes('database error') || errorMessage.includes('database') || errorMessage.includes('saving')) {
        errorCode = 'database_error'
      } else if (errorMessage.includes('network') || errorMessage.includes('connection')) {
        errorCode = 'network_error'
      }

      return NextResponse.redirect(new URL(`/login?error=${errorCode}`, requestUrl.origin))
    }

    // Get user to check if profile is complete
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      console.error('OAuth: No user found after code exchange')
      return NextResponse.redirect(new URL('/login?error=auth_failed', requestUrl.origin))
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

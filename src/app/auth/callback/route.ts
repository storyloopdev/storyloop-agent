import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { listUserWorkspaces, addWorkspaceMember } from '@/lib/db/queries/workspaces'
import { getPendingInvitation, clearPendingInvitation } from '@/lib/invitation/context'
import {
  findInvitationByToken,
  isInvitationValid,
  acceptInvitation as acceptInvitationQuery,
} from '@/lib/db/queries/invitations'
import { setCurrentWorkspaceId } from '@/lib/workspace/context'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'auth-callback' })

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
    logger.error('OAuth provider error', { error, errorDescription })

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
      logger.error('OAuth code exchange error', {
        message: exchangeError.message,
        status: exchangeError.status,
        name: exchangeError.name,
      })

      // Specific error mapping for better user feedback
      let errorCode = 'auth_failed'
      const errorMessage = exchangeError.message?.toLowerCase() || ''

      if (errorMessage.includes('unable to exchange') || errorMessage.includes('external code')) {
        errorCode = 'oauth_config_error'
        logger.error('OAuth configuration error - check Supabase provider settings and redirect URLs')
      } else if (errorMessage.includes('database error') || errorMessage.includes('database') || errorMessage.includes('saving')) {
        errorCode = 'database_error'
      } else if (errorMessage.includes('network') || errorMessage.includes('connection')) {
        errorCode = 'network_error'
      }

      return NextResponse.redirect(new URL(`/login?error=${errorCode}`, requestUrl.origin))
    }

    // Get user to check if profile is complete
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      logger.error('No user found after code exchange')
      return NextResponse.redirect(new URL('/login?error=auth_failed', requestUrl.origin))
    }

    // Check for pending invitation
    const pendingInvitationToken = await getPendingInvitation()

    if (pendingInvitationToken) {
      // Validate invitation
      const isValid = await isInvitationValid(pendingInvitationToken)

      if (isValid) {
        const invitation = await findInvitationByToken(pendingInvitationToken)

        if (invitation && user.email?.toLowerCase() === invitation.email.toLowerCase()) {
          try {
            // Accept invitation and add user to workspace
            await acceptInvitationQuery(pendingInvitationToken, user.id)
            await addWorkspaceMember({
              workspaceId: invitation.workspace_id,
              userId: user.id,
              role: invitation.role as 'MEMBER' | 'ADMIN' | 'OWNER',
            })

            // Set workspace context
            const workspaceId = invitation.workspace_id
            await setCurrentWorkspaceId(workspaceId)

            // Clear pending invitation cookie
            await clearPendingInvitation()

            logger.info('Invitation accepted', { workspaceId: invitation.workspace_id, role: invitation.role })

            // Check if profile is complete
            const metadata = user.user_metadata
            const hasProfile = metadata?.username && metadata?.name

            if (!hasProfile) {
              return NextResponse.redirect(new URL('/auth/complete-profile', requestUrl.origin))
            }

            // Invited users skip onboarding and go directly to app
            return NextResponse.redirect(new URL('/review', requestUrl.origin))
          } catch (error) {
            logger.error('Failed to accept invitation', { error: error instanceof Error ? error.message : String(error) })
            await clearPendingInvitation()
          }
        } else {
          logger.warn('Invitation email mismatch', { invitationEmail: invitation?.email, userEmail: user.email })
          await clearPendingInvitation()
        }
      } else {
        logger.warn('Pending invitation invalid or expired')
        await clearPendingInvitation()
      }
    }

    // Normal flow: Check if profile is complete (has username and name)
    const metadata = user.user_metadata
    const hasProfile = metadata?.username && metadata?.name
    const userWorkspaces = await listUserWorkspaces(user.id)
    const hasWorkspace = userWorkspaces.length > 0

    // Redirect to unified onboarding wizard if profile or workspace incomplete
    if (!hasProfile || !hasWorkspace) {
      return NextResponse.redirect(new URL('/onboarding', requestUrl.origin))
    }

    // Check if setup is complete (all required onboarding steps done)
    const { isSetupComplete } = await import('@/lib/onboarding/status')
    const workspaceId = userWorkspaces[0].id
    const setupComplete = await isSetupComplete(workspaceId)

    if (!setupComplete) {
      return NextResponse.redirect(new URL('/onboarding', requestUrl.origin))
    }
  }

  // All checks passed - profile + workspace + setup complete
  return NextResponse.redirect(new URL('/review', request.url))
}

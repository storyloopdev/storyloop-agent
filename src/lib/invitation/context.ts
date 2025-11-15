import { cookies } from 'next/headers'
import { createLogger } from '@/lib/logger'

const logger = createLogger({ module: 'invitation-context' })

const INVITATION_COOKIE_NAME = 'adno_pending_invitation'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7 // 7 days (matches invitation expiry)

/**
 * Store a pending invitation token in a secure cookie
 * This allows the invitation context to persist through the auth flow
 */
export async function setPendingInvitation(token: string): Promise<void> {
  const cookieStore = await cookies()

  cookieStore.set(INVITATION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  })

  logger.debug('Pending invitation token stored in cookie', {
    token: token.substring(0, 8) + '...',
  })
}

/**
 * Retrieve the pending invitation token from cookie
 * Returns null if no pending invitation exists
 */
export async function getPendingInvitation(): Promise<string | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(INVITATION_COOKIE_NAME)?.value ?? null

  if (token) {
    logger.debug('Retrieved pending invitation from cookie', {
      token: token.substring(0, 8) + '...',
    })
  }

  return token
}

/**
 * Clear the pending invitation cookie
 * Should be called after successful invitation acceptance or expiry
 */
export async function clearPendingInvitation(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(INVITATION_COOKIE_NAME)

  logger.debug('Pending invitation cookie cleared')
}

/**
 * Check if a pending invitation exists
 */
export async function hasPendingInvitation(): Promise<boolean> {
  const token = await getPendingInvitation()
  return token !== null
}

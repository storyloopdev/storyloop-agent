'use server'

import { setPendingInvitation } from '@/lib/invitation/context'

/**
 * Server action to store invitation token in cookie
 * This needs to be a server action because Next.js 15+ doesn't allow
 * setting cookies in Server Components
 */
export async function storeInvitationToken(token: string) {
  await setPendingInvitation(token)
}

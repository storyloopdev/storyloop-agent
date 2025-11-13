import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/auth/guards'
import { getUserRole } from '@/lib/db/queries/users'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const session = await requireAuth()
  const isAdmin = getUserRole(session.user) === 'ADMIN'

  // Redirect to first settings tab (Azure DevOps) - better UX than showing a landing page
  redirect('/settings/ado')
}

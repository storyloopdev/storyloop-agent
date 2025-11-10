import { redirect } from 'next/navigation'
import { getSessionWithAdminCheck } from '@/lib/auth/guards'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const { isAdmin } = await getSessionWithAdminCheck()

  // Redirect to appropriate first section
  if (isAdmin) {
    redirect('/settings/ado')
  } else {
    redirect('/settings/sync')
  }
}

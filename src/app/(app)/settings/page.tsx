import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const session = await auth()
  const isAdmin = session?.user?.role === 'ADMIN'

  // Redirect to appropriate first section
  if (isAdmin) {
    redirect('/settings/ado')
  } else {
    redirect('/settings/sync')
  }
}

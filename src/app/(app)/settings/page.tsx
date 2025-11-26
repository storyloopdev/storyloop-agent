import { redirect } from 'next/navigation'
import { requireWorkspaceAdmin } from '@/lib/auth/guards'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  await requireWorkspaceAdmin()

  // Redirect to first settings tab (Azure DevOps) - better UX than showing a landing page
  redirect('/settings/ado')
}

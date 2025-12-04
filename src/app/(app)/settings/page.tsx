import { redirect } from 'next/navigation'
import { requireWorkspaceAdmin } from '@/lib/auth/guards'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  await requireWorkspaceAdmin()

  // Redirect to agents dashboard - ADO setup happens during onboarding
  redirect('/settings/agents/dashboard')
}

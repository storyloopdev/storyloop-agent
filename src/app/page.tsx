import { redirect } from 'next/navigation'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'

export default async function Home() {
  // Check authentication
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  // Check if user has workspace
  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    redirect('/onboarding')
  }

  // Check if onboarding is complete
  const { isSetupComplete } = await import('@/lib/onboarding/status')
  const setupComplete = await isSetupComplete(workspaceId)

  if (!setupComplete) {
    redirect('/onboarding')
  }

  // All checks passed → go to main app
  redirect('/review')
}

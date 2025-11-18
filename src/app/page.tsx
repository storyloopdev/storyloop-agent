import { redirect } from 'next/navigation'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { setupService } from '@shared/services/setup.service'
import { getUserRole } from '@/lib/db/queries/users'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import { PlatformPermissions } from '@/lib/permissions'

export default async function Home() {
  // Check authentication
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login')
  }

  const role = getUserRole(user)

  // Get workspace context
  const workspaceId = await getCurrentWorkspaceId()
  if (workspaceId) {
    const isADOConfigured = await setupService.isADOConfigured(workspaceId)
    if (!isADOConfigured && PlatformPermissions.isAdmin(role)) {
      redirect('/settings')
    }
  }

  redirect('/review')
}

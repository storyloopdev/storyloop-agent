import Link from 'next/link'
import { TrophyIcon } from 'lucide-react'
import { WorkspacePermissions, type WorkspaceRole } from '@/lib/permissions'
import { SignOutButton } from './sign-out-button'
import { NavLinks } from './nav-links'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserPointSummary } from '@/lib/db/queries/point-events'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'

interface TopBarProps {
  workspaces?: Array<{
    id: string
    name: string
    slug: string
    role: string
  }>
  currentWorkspace?: {
    id: string
    name: string
    slug: string
  }
  userWorkspaceRole?: WorkspaceRole | null
}

export async function TopBar({
  workspaces = [],
  currentWorkspace,
  userWorkspaceRole = null
}: TopBarProps) {
  const canViewSettings = WorkspacePermissions.canViewSettings(userWorkspaceRole)

  // Fetch user and points data server-side
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  let totalPoints: number | null = null
  if (user) {
    const workspaceId = await getCurrentWorkspaceId()
    if (workspaceId) {
      const summary = await getUserPointSummary(user.id, workspaceId, {
        includeRecentEvents: false,
      })
      totalPoints = summary.totalPoints
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <div className="mr-4 flex items-center gap-6">
          <Link 
            href="/review" 
            className="flex items-center gap-2 font-semibold text-foreground hover:opacity-80 transition-opacity"
          >
            <span className="text-lg">Storyloop</span>
          </Link>
          <NavLinks canViewSettings={canViewSettings} />
        </div>
        <div className="flex flex-1 items-center justify-end gap-3">
          {user && (
            <>
              {totalPoints !== null && (
                <div className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
                  <TrophyIcon className="h-4 w-4 text-amber-600" />
                  <span className="font-medium tabular-nums text-foreground">{totalPoints.toLocaleString()}</span>
                </div>
              )}
              {(user.user_metadata?.username || user.user_metadata?.name) && (
                <div className="hidden items-center gap-1 text-sm text-muted-foreground sm:flex">
                  {user.user_metadata?.username ? (
                    <>
                      <span>@</span>
                      <span className="font-medium text-foreground">{user.user_metadata.username}</span>
                    </>
                  ) : (
                    <span className="font-medium text-foreground">{user.user_metadata?.name}</span>
                  )}
                </div>
              )}
              <SignOutButton />
            </>
          )}
        </div>
      </div>
    </header>
  )
}

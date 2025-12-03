import Link from 'next/link'
import { WorkspacePermissions, type WorkspaceRole } from '@/lib/permissions'
import { SignOutButton } from './sign-out-button'
import { NavLinks } from './nav-links'
import { createServerSupabaseClient } from '@/lib/supabase/server'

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

  // Fetch user data server-side
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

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

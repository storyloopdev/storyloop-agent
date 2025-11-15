'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { TrophyIcon, LogOutIcon } from 'lucide-react'
import { useAction } from 'next-safe-action/hooks'
import { cn } from '@shared/utils'
import { getUserPoints } from '@/app/(app)/actions'
import { createBrowserSupabaseClient } from '@/lib/supabase/client'
import { OrgPermissions, type OrganizationRole } from '@/lib/permissions'

interface TopBarProps {
  organizations?: Array<{
    id: string
    name: string
    slug: string
    role: string
  }>
  currentOrganization?: {
    id: string
    name: string
    slug: string
  }
  userOrganizationRole?: OrganizationRole | null
}

export function TopBar({
  organizations = [],
  currentOrganization,
  userOrganizationRole = null
}: TopBarProps) {
  const canViewSettings = OrgPermissions.canViewSettings(userOrganizationRole)
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const supabase = createBrowserSupabaseClient()
  
  const { execute: executeGetPoints, result: pointsResult } = useAction(getUserPoints)

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (user) {
        executeGetPoints()
      }
    }
    
    getUser()
    
    // Listen for auth state changes to refresh user
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) {
        executeGetPoints()
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase.auth, executeGetPoints])
  
  const totalPoints = pointsResult?.data?.totalPoints ?? null

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <div className="mr-4 flex items-center gap-6">
          <Link 
            href="/review" 
            className="flex items-center gap-2 font-semibold text-foreground hover:opacity-80 transition-opacity"
          >
            <span className="text-lg">adno</span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            <Link
              href="/review"
              className={cn(
                'inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                pathname.startsWith('/review')
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              Review
            </Link>
            <Link
              href="/leaderboard"
              className={cn(
                'inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                pathname.startsWith('/leaderboard')
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              Leaderboard
            </Link>
            {canViewSettings && (
              <Link
                href="/settings"
                className={cn(
                  'inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  pathname.startsWith('/settings')
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                Settings
              </Link>
            )}
          </nav>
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
              <button
                onClick={async () => {
                  await supabase.auth.signOut()
                  router.push('/login')
                }}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-9 w-9"
                title="Sign out"
              >
                <LogOutIcon className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

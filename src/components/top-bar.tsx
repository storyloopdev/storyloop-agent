'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { TrophyIcon, LogOutIcon } from 'lucide-react'
import { cn } from '@shared/utils'
import { Button } from '@/components/button'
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
  userOrganizationRole: OrganizationRole | null
}

export function TopBar({ organizations = [], currentOrganization, userOrganizationRole }: TopBarProps) {
  const canViewSettings = OrgPermissions.canViewSettings(userOrganizationRole)
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [totalPoints, setTotalPoints] = useState<number | null>(null)
  const supabase = createBrowserSupabaseClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      if (user) {
        getUserPoints().then((response) => {
          if (response?.data) {
            setTotalPoints(response.data.totalPoints)
          }
        })
      }
    })
  }, [])

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/review" className="text-xl font-bold text-zinc-900 hover:text-zinc-700">
            adno
          </Link>
          <nav className="hidden sm:flex items-center gap-4">
            <Link
              href="/review"
              className={cn(
                'text-sm font-medium transition-colors hover:text-zinc-900',
                pathname.startsWith('/review')
                  ? 'text-zinc-900'
                  : 'text-zinc-600'
              )}
            >
              Review
            </Link>
            <Link
              href="/leaderboard"
              className={cn(
                'text-sm font-medium transition-colors hover:text-zinc-900',
                pathname.startsWith('/leaderboard')
                  ? 'text-zinc-900'
                  : 'text-zinc-600'
              )}
            >
              Leaderboard
            </Link>
            {canViewSettings && (
              <Link
                href="/settings"
                className={cn(
                  'text-sm font-medium transition-colors hover:text-zinc-900',
                  pathname.startsWith('/settings')
                    ? 'text-zinc-900'
                    : 'text-zinc-600'
                )}
              >
                Settings
              </Link>
            )}
          </nav>
        </div>
        {user && (
          <div className="flex items-center gap-3">
            {totalPoints !== null && (
              <div className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-900">
                <TrophyIcon className="h-4 w-4" />
                <span>{totalPoints.toLocaleString()}</span>
              </div>
            )}
            <span className="hidden text-sm text-zinc-600 sm:block">
              {user.user_metadata?.name || user.email}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await supabase.auth.signOut()
                router.push('/login')
              }}
              className="gap-2"
            >
              <LogOutIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}

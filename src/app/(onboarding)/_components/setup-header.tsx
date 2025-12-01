'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LogOutIcon } from 'lucide-react'
import { createBrowserSupabaseClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

/**
 * Minimal header for setup flows
 * Shows only logo and logout button - no navigation clutter
 */
export function SetupHeader() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const supabase = createBrowserSupabaseClient()

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
    }
    
    getUser()
    
    // Listen for auth state changes to refresh user
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase.auth])

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/onboarding"
          className="flex items-center gap-2 font-semibold text-foreground hover:opacity-80 transition-opacity"
        >
          <span className="text-lg">Storyloop</span>
        </Link>
        {user && (
          <div className="flex items-center gap-3">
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
          </div>
        )}
      </div>
    </header>
  )
}

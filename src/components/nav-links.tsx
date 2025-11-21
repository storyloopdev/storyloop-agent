'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@shared/utils'

interface NavLinksProps {
  canViewSettings: boolean
}

export function NavLinks({ canViewSettings }: NavLinksProps) {
  const pathname = usePathname()

  return (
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
  )
}
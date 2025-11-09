'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@shared/utils'

interface SideNavItem {
  href: string
  label: string
}

interface SideNavProps {
  items: SideNavItem[]
  className?: string
}

export function SideNav({ items, className }: SideNavProps) {
  const pathname = usePathname()

  return (
    <nav className={cn('w-full', className)} aria-label="Secondary">
      <ul className="space-y-1">
        {items.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  'block rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400',
                  isActive
                    ? 'bg-neutral-100 text-neutral-900'
                    : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900',
                )}
              >
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

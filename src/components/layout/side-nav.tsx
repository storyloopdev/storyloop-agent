'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { cn } from '@shared/utils'

interface SideNavItem {
  href: string
  label: string
}

interface SideNavGroup {
  title?: string
  items: SideNavItem[]
}

interface SideNavProps {
  items?: SideNavItem[]
  groups?: SideNavGroup[]
  className?: string
}

export function SideNav({ items = [], groups, className }: SideNavProps) {
  const pathname = usePathname()

  // If groups are provided, use them; otherwise use flat items
  const navGroups = groups || (items.length > 0 ? [{ items }] : [])

  return (
    <nav className={cn('w-full', className)} aria-label="Secondary">
      <div className="space-y-6">
        {navGroups.map((group, groupIndex) => (
          <div key={groupIndex}>
            {group.title && (
              <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                {group.title}
              </h3>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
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
            {groupIndex < navGroups.length - 1 && (
              <div className="mt-6 border-t border-neutral-200" />
            )}
          </div>
        ))}
      </div>
    </nav>
  )
}

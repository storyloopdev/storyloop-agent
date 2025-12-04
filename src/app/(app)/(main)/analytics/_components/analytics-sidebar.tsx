'use client'

/**
 * AnalyticsSidebar - Clean navigation sidebar
 *
 * Features:
 * - Role-based navigation (Operations hidden for non-admins)
 * - Date range selector
 * - Keyboard shortcuts on hover
 */

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { BarChart3, User, Lightbulb, Activity, Calendar } from 'lucide-react'
import { SidebarContent, SidebarFooter } from '@/components/sidebar'
import { SegmentedControl } from '@/components/segmented-control'
import type { DateRange } from '@/lib/api/analytics'
import { cn } from '@shared/utils'

interface NavItem {
  href: string
  label: string
  icon: typeof BarChart3
  shortcut: string
  adminOnly?: boolean
}

const navItems: NavItem[] = [
  {
    href: '/analytics',
    label: 'Workspace',
    icon: BarChart3,
    shortcut: '1',
  },
  {
    href: '/analytics/me',
    label: 'My Stats',
    icon: User,
    shortcut: '2',
  },
  {
    href: '/analytics/insights',
    label: 'Insights',
    icon: Lightbulb,
    shortcut: '3',
  },
  {
    href: '/analytics/operations',
    label: 'Operations',
    icon: Activity,
    shortcut: '4',
    adminOnly: true,
  },
]

const DATE_RANGE_OPTIONS = [
  { value: '7D', label: '7D' },
  { value: '14D', label: '14D' },
  { value: '30D', label: '30D' },
  { value: '90D', label: '90D' },
]

interface AnalyticsSidebarProps {
  isAdmin?: boolean
}

export function AnalyticsSidebar({ isAdmin = false }: AnalyticsSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const dateRange = (searchParams.get('range') as DateRange) || '30D'

  const isActive = (href: string) => {
    if (href === '/analytics') return pathname === '/analytics'
    return pathname.startsWith(href)
  }

  const handleDateRangeChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('range', value)
    router.push(`${pathname}?${params.toString()}`)
  }

  // Filter nav items based on role
  const visibleNavItems = navItems.filter(
    (item) => !item.adminOnly || isAdmin
  )

  return (
    <>
      <SidebarContent className="flex flex-col">
        {/* Date Range Section */}
        <div className="p-4 pb-3">
          <div className="flex items-center gap-2 mb-2.5">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Time Period
            </span>
          </div>
          <SegmentedControl
            options={DATE_RANGE_OPTIONS}
            value={dateRange}
            onChange={handleDateRangeChange}
          />
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 border-t border-border/30">
          <div className="space-y-0.5">
            {visibleNavItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)

              return (
                <Link
                  key={item.href}
                  href={
                    dateRange !== '30D'
                      ? `${item.href}?range=${dateRange}`
                      : item.href
                  }
                  className={cn(
                    'group flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all',
                    active
                      ? 'bg-accent text-accent-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
                  )}
                >
                  <div
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted/50 group-hover:bg-muted'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="flex-1 font-medium">{item.label}</span>
                  <kbd
                    className={cn(
                      'hidden group-hover:inline-flex h-5 min-w-[20px] items-center justify-center',
                      'rounded border text-[10px] font-mono transition-opacity',
                      active
                        ? 'border-primary/20 text-primary/70 bg-primary/5'
                        : 'border-border text-muted-foreground bg-muted/30'
                    )}
                  >
                    {item.shortcut}
                  </kbd>
                </Link>
              )
            })}
          </div>
        </nav>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="p-3 border-t border-border/30">
        <div className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground/50">
          <kbd className="px-1 py-0.5 rounded border border-border/50 font-mono">
            ?
          </kbd>
          <span>for shortcuts</span>
        </div>
      </SidebarFooter>
    </>
  )
}

'use client'

/**
 * AnalyticsSidebar - Dark navigation sidebar with warm orange brand accent
 *
 * Features:
 * - Softer dark background (#2A2A2A) for balanced premium feel
 * - Warm orange active state (#F5A962) for gentle brand emphasis
 * - Structured hierarchy with section labels
 * - Semantic icon colors (blue, purple, amber, cyan)
 * - Role-based navigation (Operations hidden for non-admins)
 * - Date range selector with dark variant
 * - Clean, minimal design without animations or keyboard hints
 */

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { BarChart3, User, Lightbulb, Activity } from 'lucide-react'
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from '@/components/sidebar'
import { SegmentedControl } from '@/components/segmented-control'
import type { DateRange } from '@/lib/api/analytics'
import { cn } from '@shared/utils'

type ColorScheme = 'workspace' | 'personal' | 'insights' | 'operations'

interface NavItem {
  href: string
  label: string
  icon: typeof BarChart3
  shortcut: string
  colorScheme: ColorScheme
  adminOnly?: boolean
}

const NAV_ITEM_COLORS = {
  workspace: {
    icon: 'text-blue-400',
    activeBg: 'bg-blue-500/10',
    activeIcon: 'text-blue-400',
  },
  personal: {
    icon: 'text-purple-400',
    activeBg: 'bg-purple-500/10',
    activeIcon: 'text-purple-400',
  },
  insights: {
    icon: 'text-amber-400',
    activeBg: 'bg-amber-500/10',
    activeIcon: 'text-amber-400',
  },
  operations: {
    icon: 'text-cyan-400',
    activeBg: 'bg-cyan-500/10',
    activeIcon: 'text-cyan-400',
  },
} as const

const navItems: NavItem[] = [
  {
    href: '/analytics',
    label: 'Workspace Overview',
    icon: BarChart3,
    shortcut: '1',
    colorScheme: 'workspace',
  },
  {
    href: '/analytics/me',
    label: 'Personal Stats',
    icon: User,
    shortcut: '2',
    colorScheme: 'personal',
  },
  {
    href: '/analytics/insights',
    label: 'AI Insights',
    icon: Lightbulb,
    shortcut: '3',
    colorScheme: 'insights',
  },
  {
    href: '/analytics/operations',
    label: 'Operations',
    icon: Activity,
    shortcut: '4',
    colorScheme: 'operations',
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
      <SidebarContent className="flex flex-col gap-6 p-3 bg-stone-700 border-l border-l-stone-800">
        {/* PALETTE TEST - Option 4: Warmer brown-gray (harmonizes with peachy)
          * Other options to try:
          * Option 1: bg-zinc-700 border-l-zinc-800 (Dark warm gray)
          * Option 2: bg-zinc-800 border-l-zinc-900 (Darker warm gray)
          * Option 5: bg-neutral-700 border-l-neutral-800 (Neutral dark)
          * Option 6: bg-zinc-600 border-l-zinc-700 (Medium dark gray - lighter)
        */}
        {/* Section 1: Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-zinc-300 uppercase tracking-wider">
            Views
          </SidebarGroupLabel>
          <SidebarMenu className="space-y-0.5">
            {visibleNavItems.map((item) => (
              <NavItemComponent
                key={item.href}
                item={item}
                active={isActive(item.href)}
                dateRange={dateRange}
              />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {/* Section 2: Time Period */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-zinc-300 uppercase tracking-wider px-3">
            Time Period
          </SidebarGroupLabel>
          <SegmentedControl
            variant="dark"
            options={DATE_RANGE_OPTIONS}
            value={dateRange}
            onChange={handleDateRangeChange}
          />
        </SidebarGroup>
      </SidebarContent>
    </>
  )
}

/**
 * NavItemComponent - Individual navigation item with orange active state
 */
function NavItemComponent({
  item,
  active,
  dateRange,
}: {
  item: NavItem
  active: boolean
  dateRange: string
}) {
  const Icon = item.icon
  const colors = NAV_ITEM_COLORS[item.colorScheme]

  return (
    <SidebarMenuItem>
      <Link
        href={
          dateRange !== '30D' ? `${item.href}?range=${dateRange}` : item.href
        }
        className={cn(
          'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          active
            ? 'bg-brand text-zinc-900 shadow-sm'
            : 'text-zinc-100 hover:text-white hover:bg-zinc-600/50'
        )}
      >
        <div
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-md',
            active
              ? 'bg-zinc-800/20 text-zinc-800'
              : cn(colors.activeBg, colors.activeIcon)
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <span className="flex-1 font-medium">{item.label}</span>
      </Link>
    </SidebarMenuItem>
  )
}

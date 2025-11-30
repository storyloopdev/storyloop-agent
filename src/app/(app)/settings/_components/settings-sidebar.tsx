/**
 * SettingsSidebar - Settings navigation with collapsible sections
 *
 * Must be client because:
 * - Uses usePathname hook for active state detection
 * - Uses Collapsible component with interactive expand/collapse
 */
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ChevronRight,
  Settings,
  Server,
  Key,
  Bot,
  Users,
  Building2,
  Mail,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from '@/components/ui/sidebar'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/collapsible'
import type { NavGroup, NavItem, IconName } from '../_config/nav-config'

// Map icon names to Lucide components
const iconMap: Record<IconName, LucideIcon> = {
  settings: Settings,
  server: Server,
  key: Key,
  bot: Bot,
  users: Users,
  building: Building2,
  mail: Mail,
}

interface SettingsSidebarProps {
  groups: NavGroup[]
}

export function SettingsSidebar({ groups }: SettingsSidebarProps) {
  const pathname = usePathname()

  const isActive = (href: string) => {
    const basePath = href.split('#')[0]
    return pathname === basePath || pathname.startsWith(`${basePath}/`)
  }

  const isParentActive = (item: NavItem): boolean =>
    isActive(item.href) || (item.children?.some((child) => isActive(child.href)) ?? false)

  return (
    <Sidebar>
      <SidebarContent className="p-4">
        {groups.map((group) => (
          <SidebarGroup key={group.title} className="p-0">
            <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground px-0 mb-2">
              {group.title}
            </SidebarGroupLabel>
            <SidebarMenu className="gap-1">
              {group.items
                .filter((item) => item.showInNav !== false)
                .map((item) => (
                  <NavMenuItem
                    key={item.href}
                    item={item}
                    isActive={isActive}
                    isParentActive={isParentActive}
                  />
                ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  )
}

function NavMenuItem({
  item,
  isActive,
  isParentActive,
}: {
  item: NavItem
  isActive: (href: string) => boolean
  isParentActive: (item: NavItem) => boolean
}) {
  const visibleChildren =
    item.children?.filter((c) => c.showInNav !== false) || []
  const hasChildren = visibleChildren.length > 0
  const Icon = item.icon ? iconMap[item.icon] : null

  if (!hasChildren) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={isActive(item.href)}
          className="text-sm font-medium text-foreground hover:bg-muted/50 data-[active=true]:bg-muted data-[active=true]:text-foreground"
        >
          <Link href={item.href}>
            {Icon && <Icon className="size-4 text-muted-foreground" />}
            <span>{item.label}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }

  return (
    <Collapsible
      defaultOpen={isParentActive(item)}
      className="group/collapsible"
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            isActive={isParentActive(item)}
            className="text-sm font-medium text-foreground hover:bg-muted/50 data-[active=true]:bg-muted data-[active=true]:text-foreground"
          >
            {Icon && <Icon className="size-4 text-muted-foreground" />}
            <span>{item.label}</span>
            <ChevronRight className="ml-auto size-4 text-muted-foreground transition-transform group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub className="border-l border-border ml-4 pl-3">
            {visibleChildren.map((child) => (
              <SidebarMenuSubItem key={child.href}>
                <SidebarMenuSubButton
                  asChild
                  isActive={isActive(child.href)}
                  className="text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 data-[active=true]:text-foreground data-[active=true]:bg-muted/50"
                >
                  <Link href={child.href}>{child.label}</Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

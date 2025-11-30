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
    <Sidebar collapsible="none" className="shrink-0 border-r">
      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>
            <SidebarMenu>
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
        <SidebarMenuButton asChild isActive={isActive(item.href)}>
          <Link href={item.href}>
            {Icon && <Icon />}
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
          <SidebarMenuButton isActive={isParentActive(item)}>
            {Icon && <Icon />}
            <span>{item.label}</span>
            <ChevronRight className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {visibleChildren.map((child) => (
              <SidebarMenuSubItem key={child.href}>
                <SidebarMenuSubButton asChild isActive={isActive(child.href)}>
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

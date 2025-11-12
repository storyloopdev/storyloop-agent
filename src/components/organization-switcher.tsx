'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/dropdown-menu'
import { Button } from '@/components/button'
import { Check, ChevronDown, Plus, Building2 } from 'lucide-react'

interface Organization {
  id: string
  name: string
  slug: string
  role: string
}

interface OrganizationSwitcherProps {
  organizations: Organization[]
  currentOrganizationId: string
  currentOrganizationName: string
  onSwitchOrganization: (organizationId: string) => Promise<void>
  onCreateOrganization: () => void
}

export function OrganizationSwitcher({
  organizations,
  currentOrganizationId,
  currentOrganizationName,
  onSwitchOrganization,
  onCreateOrganization,
}: OrganizationSwitcherProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleSwitch = async (organizationId: string) => {
    if (organizationId === currentOrganizationId) {
      setOpen(false)
      return
    }

    startTransition(async () => {
      try {
        await onSwitchOrganization(organizationId)
        setOpen(false)
        router.refresh()
      } catch (error) {
        console.error('Failed to switch organization:', error)
      }
    })
  }

  const handleCreateNew = () => {
    setOpen(false)
    onCreateOrganization()
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild suppressHydrationWarning>
        <Button
          variant="outline"
          className="w-[200px] justify-between"
          disabled={isPending}
          suppressHydrationWarning
        >
          <div className="flex items-center gap-2 truncate">
            <Building2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{currentOrganizationName}</span>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[200px]">
        <DropdownMenuLabel>Organizations</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onClick={() => handleSwitch(org.id)}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex flex-col">
                <span className="text-sm font-medium">{org.name}</span>
                <span className="text-xs text-muted-foreground capitalize">
                  {org.role.toLowerCase()}
                </span>
              </div>
              {org.id === currentOrganizationId && (
                <Check className="h-4 w-4 ml-2" />
              )}
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleCreateNew} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-2" />
          <span>Create organization</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

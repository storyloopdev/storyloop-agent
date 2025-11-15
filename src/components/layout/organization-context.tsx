'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAction } from 'next-safe-action/hooks'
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
import { CreateOrganizationDialog } from '@/components/create-organization-dialog'
import { switchOrganization } from '@/app/(app)/organizations/actions'
import { createOrganizationAction } from '@/app/(app)/organizations/actions'
import { cn } from '@shared/utils'

interface Organization {
  id: string
  name: string
  slug: string
  role: string
}

interface OrganizationContextProps {
  organizations: Organization[]
  currentOrganizationId: string
  currentOrganizationName: string
  className?: string
}

export function OrganizationContext({
  organizations,
  currentOrganizationId,
  currentOrganizationName,
  className,
}: OrganizationContextProps) {
  const [open, setOpen] = useState(false)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const router = useRouter()

  const { execute: executeSwitchOrg, status: switchStatus } = useAction(switchOrganization, {
    onSuccess: () => {
      setOpen(false)
      router.refresh()
    },
  })

  const { execute: executeCreateOrg, status: createStatus } = useAction(createOrganizationAction, {
    onSuccess: () => {
      setCreateDialogOpen(false)
      router.refresh()
    },
  })

  const handleSwitch = (organizationId: string) => {
    if (organizationId === currentOrganizationId) {
      setOpen(false)
      return
    }
    executeSwitchOrg({ organizationId })
  }

  const handleCreateOrganization = (name: string) => {
    executeCreateOrg({ name })
  }
  
  const isPending = switchStatus === 'executing' || createStatus === 'executing'

  return (
    <>
      <div className={cn('mb-6', className)}>
        <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
          <DropdownMenuTrigger asChild suppressHydrationWarning>
            <Button
              variant="outline"
              className="w-full justify-between bg-white hover:bg-neutral-50"
              disabled={isPending}
              suppressHydrationWarning
            >
              <div className="flex items-center gap-2 truncate">
                <Building2 className="h-4 w-4 shrink-0 text-neutral-500" />
                <span className="truncate text-sm font-medium text-neutral-900">
                  {currentOrganizationName}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[var(--radix-dropdown-menu-trigger-width)]">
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
            <DropdownMenuItem
              onClick={() => {
                setOpen(false)
                setCreateDialogOpen(true)
              }}
              className="cursor-pointer"
            >
              <Plus className="h-4 w-4 mr-2" />
              <span>Create organization</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CreateOrganizationDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreateOrganization={handleCreateOrganization}
      />
    </>
  )
}


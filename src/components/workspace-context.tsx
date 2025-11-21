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
import { CreateWorkspaceDialog } from '@/components/create-workspace-dialog'
import { switchWorkspace } from '@/app/(app)/workspaces/actions'
import { createWorkspaceAction } from '@/app/(app)/workspaces/actions'
import { cn } from '@shared/utils'

interface Workspace {
  id: string
  name: string
  slug: string
  role: string
}

interface WorkspaceContextProps {
  workspaces: Workspace[]
  currentWorkspaceId: string
  currentWorkspaceName: string
  className?: string
}

export function WorkspaceContext({
  workspaces,
  currentWorkspaceId,
  currentWorkspaceName,
  className,
}: WorkspaceContextProps) {
  const [open, setOpen] = useState(false)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const router = useRouter()

  const { execute: executeSwitchWorkspace, status: switchStatus } = useAction(switchWorkspace, {
    onSuccess: () => {
      setOpen(false)
      router.refresh()
    },
  })

  const { execute: executeCreateWorkspace, status: createStatus } = useAction(createWorkspaceAction, {
    onSuccess: () => {
      setCreateDialogOpen(false)
      router.refresh()
    },
  })

  const handleSwitch = (workspaceId: string) => {
    if (workspaceId === currentWorkspaceId) {
      setOpen(false)
      return
    }
    executeSwitchWorkspace({ workspaceId })
  }

  const handleCreateWorkspace = (name: string) => {
    executeCreateWorkspace({ name })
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
                  {currentWorkspaceName}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[var(--radix-dropdown-menu-trigger-width)]">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {workspaces.map((workspace) => (
              <DropdownMenuItem
                key={workspace.id}
                onClick={() => handleSwitch(workspace.id)}
                className="cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{workspace.name}</span>
                    <span className="text-xs text-muted-foreground capitalize">
                      {workspace.role.toLowerCase()}
                    </span>
                  </div>
                  {workspace.id === currentWorkspaceId && (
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
              <span>Create workspace</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CreateWorkspaceDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreateWorkspace={handleCreateWorkspace}
      />
    </>
  )
}


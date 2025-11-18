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

interface Workspace {
  id: string
  name: string
  slug: string
  role: string
}

interface WorkspaceSwitcherProps {
  workspaces: Workspace[]
  currentWorkspaceId: string
  currentWorkspaceName: string
  onSwitchWorkspace: (workspaceId: string) => Promise<void>
  onCreateWorkspace: () => void
}

export function WorkspaceSwitcher({
  workspaces,
  currentWorkspaceId,
  currentWorkspaceName,
  onSwitchWorkspace,
  onCreateWorkspace,
}: WorkspaceSwitcherProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleSwitch = async (workspaceId: string) => {
    if (workspaceId === currentWorkspaceId) {
      setOpen(false)
      return
    }

    startTransition(async () => {
      try {
        await onSwitchWorkspace(workspaceId)
        setOpen(false)
        router.refresh()
      } catch (error) {
        console.error('Failed to switch workspace:', error)
      }
    })
  }

  const handleCreateNew = () => {
    setOpen(false)
    onCreateWorkspace()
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
            <span className="truncate">{currentWorkspaceName}</span>
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[200px]">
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
        <DropdownMenuItem onClick={handleCreateNew} className="cursor-pointer">
          <Plus className="h-4 w-4 mr-2" />
          <span>Create workspace</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/dialog'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Stack } from '@/components/layout'
import { Key } from 'lucide-react'

const meta = {
  title: 'Components/Dialog/Dialog',
  component: Dialog,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Modal dialog component with semantic header variants. DialogHeader supports `variant` prop (default, success, warning, error, info) for visual emphasis with colored IconCircle.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default dialog with no variant - backward compatible with existing usage.
 * Use for form dialogs and neutral content.
 */
export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create workspace</DialogTitle>
            <DialogDescription>
              Enter a name for your new workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" placeholder="My Workspace" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Success variant with green IconCircle.
 * Use for completion states, generated content, or successful operations.
 */
export const SuccessVariant: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="success">
            <DialogTitle>API key generated</DialogTitle>
            <DialogDescription>
              Your new API key has been created successfully.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-neutral-50 border border-neutral-200 rounded-md px-3 py-2.5 font-mono text-sm">
              agnt_a1b2c3d4e5f6g7h8...
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Warning variant with amber IconCircle.
 * Use for caution messages, one-time displays, or actions requiring attention.
 */
export const WarningVariant: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="warning">
            <DialogTitle>Save your API key</DialogTitle>
            <DialogDescription>
              This is the only time you&apos;ll see this key. Store it securely.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-sm text-amber-900">
              After closing this dialog, you won&apos;t be able to view the full key again.
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>I&apos;ve saved it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Error variant with red IconCircle.
 * Use for destructive action confirmations like delete or revoke.
 */
export const ErrorVariant: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="error">
            <DialogTitle>Revoke API key?</DialogTitle>
            <DialogDescription>
              This will permanently revoke the key. Any agents using this key will no longer be able to authenticate.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => setOpen(false)}
            >
              Revoke permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Info variant with blue IconCircle.
 * Use for informational dialogs, help content, or tips.
 */
export const InfoVariant: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="info">
            <DialogTitle>About API keys</DialogTitle>
            <DialogDescription>
              API keys are used to authenticate background workers with your workspace.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 text-sm text-neutral-600">
            <ul className="list-disc list-inside space-y-1">
              <li>Keys are encrypted and stored securely</li>
              <li>You can create multiple keys for different agents</li>
              <li>Disable or revoke keys at any time</li>
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>Got it</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Custom icon override - use any Lucide icon instead of the variant default.
 */
export const CustomIcon: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="success" icon={Key}>
            <DialogTitle>Key ready</DialogTitle>
            <DialogDescription>
              Using a custom Key icon instead of the default CheckCircle.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * All header variants side by side for comparison.
 * Note: Uses plain elements instead of DialogTitle/DialogDescription
 * since those require Dialog context.
 */
export const AllVariants: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <Stack gap={6}>
      <div className="border rounded-lg p-6">
        <DialogHeader>
          <h2 className="text-lg font-semibold leading-none tracking-tight">Default (no variant)</h2>
          <p className="text-sm text-neutral-500">Standard dialog header without icon.</p>
        </DialogHeader>
      </div>
      <div className="border rounded-lg p-6">
        <DialogHeader variant="success">
          <h2 className="text-lg font-semibold leading-none tracking-tight">Success variant</h2>
          <p className="text-sm text-neutral-500">Green icon for completion states.</p>
        </DialogHeader>
      </div>
      <div className="border rounded-lg p-6">
        <DialogHeader variant="warning">
          <h2 className="text-lg font-semibold leading-none tracking-tight">Warning variant</h2>
          <p className="text-sm text-neutral-500">Amber icon for caution messages.</p>
        </DialogHeader>
      </div>
      <div className="border rounded-lg p-6">
        <DialogHeader variant="error">
          <h2 className="text-lg font-semibold leading-none tracking-tight">Error variant</h2>
          <p className="text-sm text-neutral-500">Red icon for destructive actions.</p>
        </DialogHeader>
      </div>
      <div className="border rounded-lg p-6">
        <DialogHeader variant="info">
          <h2 className="text-lg font-semibold leading-none tracking-tight">Info variant</h2>
          <p className="text-sm text-neutral-500">Blue icon for informational content.</p>
        </DialogHeader>
      </div>
    </Stack>
  ),
}

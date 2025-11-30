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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import { Copy, Check } from 'lucide-react'
import { COPY_FEEDBACK_DURATION_MS } from '@/lib/constants'

const meta = {
  title: 'Patterns/DialogPatterns',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Common dialog patterns showing how to compose Dialog components for real-world use cases. Each pattern demonstrates consistent structure and UX.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Form Dialog Pattern
 *
 * Use for collecting user input: creating resources, editing settings.
 * - Wrap content in `<form>` for Enter key submission
 * - Default variant (no icon) keeps focus on the form
 * - Cancel button uses `type="button"`, submit uses `type="submit"`
 * - Keyboard: Enter submits, Escape cancels (Radix built-in)
 */
export const FormDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault()
      setOpen(false)
    }
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Generate API key</DialogTitle>
              <DialogDescription>
                Create a new API key for authenticating agents.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="key-name">
                  Name <span className="text-red-500">*</span>
                </Label>
                <Input id="key-name" placeholder="e.g., Production agent" autoFocus />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiration">Expiration</Label>
                <Select defaultValue="never">
                  <SelectTrigger id="expiration">
                    <SelectValue placeholder="Never" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="never">Never</SelectItem>
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                    <SelectItem value="90">90 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Generate key</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Confirmation Dialog Pattern (Destructive)
 *
 * Use for confirming destructive actions: delete, revoke, remove.
 * - Error variant with red icon signals danger
 * - Clear explanation of consequences
 * - Destructive button styling
 */
export const ConfirmationDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="error">
            <DialogTitle>Revoke API key?</DialogTitle>
            <DialogDescription>
              This will permanently revoke the key <strong>&quot;Production agent&quot;</strong>.
              Any agents using this key will no longer be able to authenticate.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => setOpen(false)}>
              Revoke permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

/**
 * Result Dialog Pattern
 *
 * Use for displaying results: generated secrets, completion messages.
 * - Success variant for completion
 * - Copy functionality for sensitive data
 */
export const ResultDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    const [copied, setCopied] = useState(false)
    const apiKey = 'agnt_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6'
    const keyPrefix = 'agnt_a1b2'

    const handleCopy = () => {
      navigator.clipboard.writeText(apiKey)
      setCopied(true)
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    }

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="success">
            <DialogTitle>API key generated</DialogTitle>
            <DialogDescription>
              Save this key now. You won&apos;t be able to see it again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>API key</Label>
              <div className="flex gap-2">
                <div className="flex-1 bg-neutral-100 border border-neutral-200 rounded-md px-3 py-2.5 font-mono text-sm select-all break-all">
                  {apiKey}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="shrink-0"
                  aria-label={copied ? 'Copied' : 'Copy API key'}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              After closing, you&apos;ll only see the prefix <span className="font-mono">{keyPrefix}...</span>
            </p>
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
 * Info Dialog Pattern
 *
 * Use for help content, explanations, or informational messages.
 * - Info variant with blue icon
 * - No destructive actions
 * - Single dismissal button
 */
export const InfoDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="info">
            <DialogTitle>About API keys</DialogTitle>
            <DialogDescription>
              Learn how API keys work and best practices for managing them.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3 text-sm text-neutral-600">
            <p>
              API keys authenticate background workers (agents) with your workspace.
              Each key provides secure access to workspace resources.
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Create separate keys for each agent or environment</li>
              <li>Set expiration dates for temporary access</li>
              <li>Revoke keys immediately if compromised</li>
              <li>Keys are encrypted at rest</li>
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
 * Delete Member Confirmation
 *
 * Another example of the confirmation pattern for removing workspace members.
 */
export const DeleteMemberDialog: Story = {
  render: () => {
    const [open, setOpen] = useState(true)
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader variant="error">
            <DialogTitle>Remove member</DialogTitle>
            <DialogDescription>
              This will remove <strong>john@example.com</strong> from the workspace.
              They will lose access to all workspace resources immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => setOpen(false)}>
              Remove member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
  },
}

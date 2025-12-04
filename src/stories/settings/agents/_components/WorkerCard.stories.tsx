import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { Stack } from '@/components/layout'

// Simplified WorkerCard for Storybook that doesn't require real worker settings
interface WorkerCardProps {
  name: string
  description: string
  workerType: 'scheduled' | 'event'
  isEnabled: boolean
  isLoading?: boolean
  onToggle?: (enabled: boolean) => void
  children?: React.ReactNode
}

// Import Switch component for the mock
import { Switch } from '@/components/switch'
import { WorkerTypeBadge } from '@/app/(app)/settings/agents/_components/worker-type-badge'
import { Loader2 } from 'lucide-react'
import { cn } from '@shared/utils'

function WorkerCardMock({
  name,
  description,
  workerType,
  isEnabled,
  isLoading = false,
  onToggle,
  children,
}: WorkerCardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border transition-all',
        'shadow-sm hover:shadow-md',
        isEnabled ? 'bg-card border-border' : 'bg-transparent border-border/50'
      )}
    >
      {/* Header row: Name + Description + Toggle */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-base font-medium">{name}</span>
            <WorkerTypeBadge type={workerType} />
          </div>
          <div className="text-sm text-muted-foreground mt-0.5">{description}</div>
        </div>
        <div className="ml-4 flex items-center flex-shrink-0">
          {isLoading && (
            <Loader2 className="h-4 w-4 animate-spin mr-2 text-muted-foreground" />
          )}
          <Switch
            checked={isEnabled}
            onCheckedChange={onToggle}
            disabled={isLoading}
          />
        </div>
      </div>

      {/* Settings row: Always visible when enabled */}
      {isEnabled && children && (
        <div className="px-4 pb-4 pt-2 border-t border-border/50">
          {children}
        </div>
      )}
    </div>
  )
}

const meta = {
  title: 'Settings/Agents/WorkerCard',
  component: WorkerCardMock,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Card component for displaying and configuring background workers. Features toggle switch, loading states, and expandable settings area.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    workerType: {
      control: 'select',
      options: ['scheduled', 'event'],
      description: 'The type of worker (scheduled runs periodically, event runs on triggers)',
    },
    isEnabled: {
      control: 'boolean',
      description: 'Whether the worker is enabled',
    },
    isLoading: {
      control: 'boolean',
      description: 'Shows loading spinner when toggling',
    },
  },
} satisfies Meta<typeof WorkerCardMock>

export default meta
type Story = StoryObj<typeof meta>

// Mock SettingRow for stories
function MockSettingRow({ label, description, value }: { label: string; description: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/40 px-3 py-2.5">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
      </div>
      <div className="flex rounded-md border bg-muted/50 p-0.5">
        {['1h', '8h', '24h'].map((opt) => (
          <button
            key={opt}
            className={`px-3 py-1 text-xs rounded ${
              opt === value ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

export const Default: Story = {
  args: {
    name: 'Fetcher',
    description: 'Syncs work items from Azure DevOps',
    workerType: 'scheduled',
    isEnabled: true,
    isLoading: false,
  },
}

export const Disabled: Story = {
  args: {
    name: 'Suggestion Engine',
    description: 'Analyzes work items and generates improvement suggestions',
    workerType: 'event',
    isEnabled: false,
    isLoading: false,
  },
}

export const Loading: Story = {
  args: {
    name: 'Logger',
    description: 'Collects and sends diagnostic logs',
    workerType: 'scheduled',
    isEnabled: true,
    isLoading: true,
  },
}

export const WithSettings: Story = {
  args: {
    name: 'Fetcher',
    description: 'Syncs work items from Azure DevOps',
    workerType: 'scheduled',
    isEnabled: true,
  },
  render: () => {
    const [enabled, setEnabled] = useState(true)
    return (
      <div className="max-w-lg">
        <WorkerCardMock
          name="Fetcher"
          description="Syncs work items from Azure DevOps"
          workerType="scheduled"
          isEnabled={enabled}
          onToggle={setEnabled}
        >
          <div className="space-y-2 pt-2">
            <MockSettingRow
              label="Fetch interval"
              description="How often to pull work items from Azure DevOps"
              value="8h"
            />
            <MockSettingRow
              label="Items per fetch"
              description="Maximum work items to pull each run"
              value="1h"
            />
          </div>
        </WorkerCardMock>
      </div>
    )
  },
}

export const AllWorkers: Story = {
  args: {
    name: 'Fetcher',
    description: 'Syncs work items from Azure DevOps',
    workerType: 'scheduled',
    isEnabled: true,
  },
  render: () => (
    <Stack gap={3} className="max-w-lg">
      <WorkerCardMock
        name="Fetcher"
        description="Syncs work items from Azure DevOps"
        workerType="scheduled"
        isEnabled={true}
      />
      <WorkerCardMock
        name="Suggestion Engine"
        description="Analyzes work items and generates improvement suggestions"
        workerType="event"
        isEnabled={true}
      />
      <WorkerCardMock
        name="Logger"
        description="Collects and sends diagnostic logs"
        workerType="scheduled"
        isEnabled={false}
      />
      <WorkerCardMock
        name="Maintenance"
        description="Cleans up old data and optimizes storage"
        workerType="scheduled"
        isEnabled={true}
      />
    </Stack>
  ),
}

/**
 * Interactive demo showing the toggle behavior and state transitions.
 */
export const Interactive: Story = {
  args: {
    name: 'Fetcher',
    description: 'Syncs work items from Azure DevOps',
    workerType: 'scheduled',
    isEnabled: true,
  },
  render: () => {
    const [workers, setWorkers] = useState({
      fetcher: true,
      suggestion: true,
      logger: false,
      maintain: true,
    })

    const toggle = (key: keyof typeof workers) => {
      setWorkers((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    return (
      <Stack gap={3} className="max-w-lg">
        <WorkerCardMock
          name="Fetcher"
          description="Syncs work items from Azure DevOps"
          workerType="scheduled"
          isEnabled={workers.fetcher}
          onToggle={() => toggle('fetcher')}
        />
        <WorkerCardMock
          name="Suggestion Engine"
          description="Analyzes work items and generates improvement suggestions"
          workerType="event"
          isEnabled={workers.suggestion}
          onToggle={() => toggle('suggestion')}
        />
        <WorkerCardMock
          name="Logger"
          description="Collects and sends diagnostic logs"
          workerType="scheduled"
          isEnabled={workers.logger}
          onToggle={() => toggle('logger')}
        />
        <WorkerCardMock
          name="Maintenance"
          description="Cleans up old data and optimizes storage"
          workerType="scheduled"
          isEnabled={workers.maintain}
          onToggle={() => toggle('maintain')}
        />
      </Stack>
    )
  },
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { WorkerTypeBadge } from '@/app/(app)/settings/agents/_components/worker-type-badge'

const meta: Meta<typeof WorkerTypeBadge> = {
  title: 'Settings/Agents/WorkerTypeBadge',
  component: WorkerTypeBadge,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'radio',
      options: ['scheduled', 'event'],
      description: 'Worker execution type',
    },
  },
}

export default meta
type Story = StoryObj<typeof WorkerTypeBadge>

export const Scheduled: Story = {
  args: {
    type: 'scheduled',
  },
}

export const Event: Story = {
  args: {
    type: 'event',
  },
}

export const AllVariants: Story = {
  render: () => (
    <div className="flex gap-4">
      <WorkerTypeBadge type="scheduled" />
      <WorkerTypeBadge type="event" />
    </div>
  ),
}

export const InContext: Story = {
  render: () => (
    <div className="space-y-3 max-w-sm">
      <div className="flex items-center gap-2 border rounded-lg px-3 py-2">
        <span className="text-sm font-medium">Fetcher</span>
        <WorkerTypeBadge type="scheduled" />
      </div>
      <div className="flex items-center gap-2 border rounded-lg px-3 py-2">
        <span className="text-sm font-medium">Suggestions</span>
        <WorkerTypeBadge type="event" />
      </div>
      <div className="flex items-center gap-2 border rounded-lg px-3 py-2">
        <span className="text-sm font-medium">Apply</span>
        <WorkerTypeBadge type="event" />
      </div>
      <div className="flex items-center gap-2 border rounded-lg px-3 py-2">
        <span className="text-sm font-medium">Logger</span>
        <WorkerTypeBadge type="scheduled" />
      </div>
      <div className="flex items-center gap-2 border rounded-lg px-3 py-2">
        <span className="text-sm font-medium">Maintain</span>
        <WorkerTypeBadge type="scheduled" />
      </div>
    </div>
  ),
}

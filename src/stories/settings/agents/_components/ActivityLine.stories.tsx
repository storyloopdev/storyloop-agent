import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ActivityLine, type ActivityPoint } from '@/app/(app)/settings/agents/_components/activity-line'

const meta: Meta<typeof ActivityLine> = {
  title: 'Settings/Agents/ActivityLine',
  component: ActivityLine,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
  },
  argTypes: {
    range: {
      control: 'select',
      options: ['1h', '6h', '24h'],
      description: 'Time range to display',
    },
    height: {
      control: { type: 'range', min: 16, max: 48, step: 4 },
      description: 'Height of the visualization in pixels',
    },
    buckets: {
      control: { type: 'range', min: 12, max: 96, step: 12 },
      description: 'Number of time buckets',
    },
  },
}

export default meta
type Story = StoryObj<typeof ActivityLine>

// Helper to generate sample data
function generateActivityData(
  count: number,
  range: '1h' | '6h' | '24h',
  options?: { errorRate?: number; burstiness?: number }
): ActivityPoint[] {
  const rangeMs = {
    '1h': 60 * 60 * 1000,
    '6h': 6 * 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
  }[range]

  const now = Date.now()
  const startTime = now - rangeMs
  const errorRate = options?.errorRate ?? 0.05
  const burstiness = options?.burstiness ?? 1

  const points: ActivityPoint[] = []

  for (let i = 0; i < count; i++) {
    // Add some burstiness - cluster events together
    const baseTime = startTime + Math.random() * rangeMs
    const burstCount = Math.floor(Math.random() * burstiness) + 1

    for (let j = 0; j < burstCount; j++) {
      const time = new Date(baseTime + Math.random() * 60000 * burstiness)
      const type: ActivityPoint['type'] =
        Math.random() < errorRate
          ? 'error'
          : Math.random() < 0.3
            ? 'task'
            : 'heartbeat'

      points.push({ time, type })
    }
  }

  return points
}

/**
 * Default activity line with typical 24h data
 */
export const Default: Story = {
  args: {
    data: generateActivityData(200, '24h'),
    range: '24h',
    height: 24,
    buckets: 48,
  },
}

/**
 * Healthy activity with consistent heartbeats
 */
export const Healthy: Story = {
  args: {
    data: generateActivityData(300, '24h', { errorRate: 0, burstiness: 2 }),
    range: '24h',
    height: 24,
  },
}

/**
 * Activity with some errors showing red bars
 */
export const WithErrors: Story = {
  args: {
    data: generateActivityData(200, '24h', { errorRate: 0.15 }),
    range: '24h',
    height: 24,
  },
}

/**
 * Sparse activity - agent with low activity
 */
export const Sparse: Story = {
  args: {
    data: generateActivityData(30, '24h'),
    range: '24h',
    height: 24,
  },
}

/**
 * Empty state - no activity data
 */
export const Empty: Story = {
  args: {
    data: [],
    range: '24h',
    height: 24,
  },
}

/**
 * 1 hour range with more detail
 */
export const OneHourRange: Story = {
  args: {
    data: generateActivityData(50, '1h', { burstiness: 3 }),
    range: '1h',
    height: 24,
    buckets: 24,
  },
}

/**
 * 6 hour range
 */
export const SixHourRange: Story = {
  args: {
    data: generateActivityData(100, '6h'),
    range: '6h',
    height: 24,
    buckets: 36,
  },
}

/**
 * Taller visualization
 */
export const Tall: Story = {
  args: {
    data: generateActivityData(200, '24h'),
    range: '24h',
    height: 40,
  },
}

/**
 * Compact visualization
 */
export const Compact: Story = {
  args: {
    data: generateActivityData(200, '24h'),
    range: '24h',
    height: 16,
    buckets: 24,
  },
}

/**
 * In context - how it might appear in a status card
 */
export const InContext: Story = {
  render: () => {
    const data = generateActivityData(200, '24h', { errorRate: 0.02 })
    return (
      <div className="border rounded-lg p-4 max-w-md">
        <div className="flex items-center gap-3 mb-3">
          <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
          <div>
            <span className="text-sm font-medium">Online</span>
            <span className="text-xs text-muted-foreground ml-3">2m ago</span>
          </div>
        </div>
        <ActivityLine data={data} range="24h" height={24} />
      </div>
    )
  },
}

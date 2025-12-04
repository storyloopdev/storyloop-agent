import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { MetricCard } from '@/app/(app)/settings/agents/_components/metric-card'

const meta = {
  title: 'Settings/Agents/MetricCard',
  component: MetricCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Minimal, typography-focused metric display. Uses subtle status indicators instead of colored backgrounds for a clean, Vercel-inspired aesthetic.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['neutral', 'success', 'warning', 'error'],
      description: 'Status variant - shows a subtle indicator dot for non-neutral states',
    },
    value: {
      control: 'text',
      description: 'The metric value to display',
    },
    label: {
      control: 'text',
      description: 'Label describing the metric',
    },
  },
} satisfies Meta<typeof MetricCard>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {
  args: {
    value: 42,
    label: 'Pending',
    variant: 'neutral',
  },
}

export const Success: Story = {
  args: {
    value: 128,
    label: 'Completed',
    variant: 'success',
  },
}

export const Warning: Story = {
  args: {
    value: 7,
    label: 'Running',
    variant: 'warning',
  },
}

export const Error: Story = {
  args: {
    value: 3,
    label: 'Failed',
    variant: 'error',
  },
}

/**
 * A row of metrics as they would appear in a dashboard.
 * Clean, typography-focused design with subtle status indicators.
 */
export const MetricsRow: Story = {
  args: {
    value: 0,
    label: 'Example',
    variant: 'neutral',
  },
  render: () => (
    <div className="grid grid-cols-4 gap-px bg-border rounded-lg overflow-hidden border border-border">
      <div className="bg-card">
        <MetricCard value={5} label="Pending" variant="neutral" />
      </div>
      <div className="bg-card">
        <MetricCard value={3} label="Running" variant="neutral" />
      </div>
      <div className="bg-card">
        <MetricCard value={847} label="Completed" variant="success" />
      </div>
      <div className="bg-card">
        <MetricCard value={4} label="Failed" variant="error" />
      </div>
    </div>
  ),
}

/**
 * Large numbers with tabular formatting for alignment.
 */
export const LargeNumbers: Story = {
  args: {
    value: 0,
    label: 'Example',
    variant: 'neutral',
  },
  render: () => (
    <div className="grid grid-cols-3 gap-4">
      <MetricCard value="12,847" label="Total Items" variant="neutral" />
      <MetricCard value="99.7%" label="Uptime" variant="success" />
      <MetricCard value="2.4ms" label="Latency" variant="neutral" />
    </div>
  ),
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CustomTooltip } from '@/app/(app)/(main)/analytics/_components/custom-tooltip'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Analytics/ChartTooltip',
  component: CustomTooltip,
  parameters: {
    layout: 'centered',
    backgrounds: { default: 'dark' },
    docs: {
      description: {
        component:
          'Dark themed tooltip for Recharts. Features gradient background, colored accent bar on left edge, and bold typography.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    active: {
      control: 'boolean',
      description: 'Whether the tooltip is visible',
    },
    label: {
      control: 'text',
      description: 'Date or category label',
    },
  },
} satisfies Meta<typeof CustomTooltip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    active: true,
    label: '2024-12-01',
    payload: [
      {
        value: 85,
        name: 'Acceptance Rate',
        color: '#34d399',
        dataKey: 'acceptance_rate',
        payload: {},
      },
    ],
    labelFormatter: (label) => {
      const date = new Date(label)
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      })
    },
    valueFormatter: (value) => `${value}% acceptance`,
  },
}

export const SingleValue: Story = {
  name: 'Single Value (Emerald)',
  args: {
    active: true,
    label: 'Dec 4',
    payload: [
      {
        value: 92,
        name: 'rate',
        color: '#34d399',
        dataKey: 'rate',
        payload: {},
      },
    ],
    valueFormatter: (value) => `${value}%`,
  },
}

export const AmberAccent: Story = {
  name: 'Single Value (Amber)',
  args: {
    active: true,
    label: 'Dec 4',
    payload: [
      {
        value: 68,
        name: 'rate',
        color: '#fbbf24',
        dataKey: 'rate',
        payload: {},
      },
    ],
    valueFormatter: (value) => `${value}%`,
  },
}

export const RedAccent: Story = {
  name: 'Single Value (Red)',
  args: {
    active: true,
    label: 'Dec 4',
    payload: [
      {
        value: 45,
        name: 'rate',
        color: '#f87171',
        dataKey: 'rate',
        payload: {},
      },
    ],
    valueFormatter: (value) => `${value}%`,
  },
}

export const MultipleValues: Story = {
  name: 'Multiple Values',
  args: {
    active: true,
    label: 'December 2024',
    payload: [
      {
        value: 156,
        name: 'Approved',
        color: '#34d399',
        dataKey: 'approved',
        payload: {},
      },
      {
        value: 23,
        name: 'Rejected',
        color: '#f87171',
        dataKey: 'rejected',
        payload: {},
      },
    ],
    valueFormatter: (value, name) => `${value} ${name.toLowerCase()}`,
  },
}

export const AllColors: Story = {
  name: 'Color Variations',
  render: () => (
    <Stack gap={4}>
      <CustomTooltip
        active
        label="High quality"
        payload={[{ value: 92, name: 'rate', color: '#34d399', dataKey: 'rate', payload: {} }]}
        valueFormatter={(v) => `${v}%`}
      />
      <CustomTooltip
        active
        label="Medium quality"
        payload={[{ value: 68, name: 'rate', color: '#fbbf24', dataKey: 'rate', payload: {} }]}
        valueFormatter={(v) => `${v}%`}
      />
      <CustomTooltip
        active
        label="Low quality"
        payload={[{ value: 45, name: 'rate', color: '#f87171', dataKey: 'rate', payload: {} }]}
        valueFormatter={(v) => `${v}%`}
      />
      <CustomTooltip
        active
        label="Neutral"
        payload={[{ value: 128, name: 'count', color: '#60a5fa', dataKey: 'count', payload: {} }]}
        valueFormatter={(v) => `${v} items`}
      />
    </Stack>
  ),
}

export const Inactive: Story = {
  name: 'Hidden (inactive)',
  args: {
    active: false,
    label: 'Dec 4',
    payload: [
      {
        value: 85,
        name: 'rate',
        color: '#34d399',
        dataKey: 'rate',
        payload: {},
      },
    ],
  },
}

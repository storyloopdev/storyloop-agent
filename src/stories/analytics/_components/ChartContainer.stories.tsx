import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ChartContainer } from '@/app/(app)/(main)/analytics/_components/chart-container'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Analytics/ChartContainer',
  component: ChartContainer,
  parameters: {
    layout: 'padded',
    backgrounds: { default: 'dark' },
    docs: {
      description: {
        component:
          'Dark gradient container for charts. Features subtle dot pattern overlay, blurred accent gradient, and optional insight footer.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-lg">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    title: {
      control: 'text',
      description: 'Main title for the chart section',
    },
    subtitle: {
      control: 'text',
      description: 'Secondary description text',
    },
    accentColor: {
      control: 'select',
      options: ['emerald', 'amber', 'red', 'blue', 'purple'],
      description: 'Accent color for the blurred gradient effect',
    },
    insight: {
      control: 'text',
      description: 'Optional insight text shown in footer',
    },
  },
} satisfies Meta<typeof ChartContainer>

export default meta
type Story = StoryObj<typeof meta>

const PlaceholderChart = ({ height = 150 }: { height?: number }) => (
  <div
    className="w-full rounded-lg bg-zinc-800/50 flex items-center justify-center text-zinc-500 text-sm"
    style={{ height }}
  >
    Chart content goes here
  </div>
)

export const Default: Story = {
  args: {
    title: 'Acceptance Rate Trend',
    subtitle: 'Daily acceptance rate over time',
    accentColor: 'blue',
    children: <PlaceholderChart />,
  },
}

export const WithInsight: Story = {
  name: 'With Insight Footer',
  args: {
    title: 'Quality by Field',
    subtitle: 'Acceptance rate per field type',
    accentColor: 'emerald',
    insight: 'Quality improving — up 5% compared to earlier in the period',
    children: <PlaceholderChart />,
  },
}

export const EmeraldAccent: Story = {
  name: 'Emerald Accent (Success)',
  args: {
    title: 'Acceptance Rate',
    subtitle: 'Currently performing well',
    accentColor: 'emerald',
    insight: 'Quality has been stable over this period',
    children: <PlaceholderChart />,
  },
}

export const AmberAccent: Story = {
  name: 'Amber Accent (Warning)',
  args: {
    title: 'Acceptance Rate',
    subtitle: 'Needs attention',
    accentColor: 'amber',
    insight: 'Quality declining — down 8% compared to earlier in the period',
    children: <PlaceholderChart />,
  },
}

export const RedAccent: Story = {
  name: 'Red Accent (Error)',
  args: {
    title: 'Acceptance Rate',
    subtitle: 'Critical issues detected',
    accentColor: 'red',
    insight: 'Quality significantly below target',
    children: <PlaceholderChart />,
  },
}

export const PurpleAccent: Story = {
  name: 'Purple Accent',
  args: {
    title: 'Field Breakdown',
    subtitle: 'Performance by category',
    accentColor: 'purple',
    children: <PlaceholderChart />,
  },
}

export const AllAccents: Story = {
  name: 'All Accent Colors',
  args: {
    title: 'Example',
    children: <PlaceholderChart height={80} />,
  },
  render: () => (
    <Stack gap={4}>
      <ChartContainer title="Emerald" accentColor="emerald">
        <PlaceholderChart height={80} />
      </ChartContainer>
      <ChartContainer title="Amber" accentColor="amber">
        <PlaceholderChart height={80} />
      </ChartContainer>
      <ChartContainer title="Red" accentColor="red">
        <PlaceholderChart height={80} />
      </ChartContainer>
      <ChartContainer title="Blue" accentColor="blue">
        <PlaceholderChart height={80} />
      </ChartContainer>
      <ChartContainer title="Purple" accentColor="purple">
        <PlaceholderChart height={80} />
      </ChartContainer>
    </Stack>
  ),
}

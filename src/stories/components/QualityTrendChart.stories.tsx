import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { QualityTrendChart } from '@/app/(app)/(main)/analytics/_components/quality-trend-chart'
import type { QualityTrendPoint } from '@/lib/api/analytics'
import { Stack } from '@/components/layout'

// Generate mock trend data
function generateTrendData(
  days: number,
  baseRate: number,
  variance: number,
  trend: 'up' | 'down' | 'stable' = 'stable'
): QualityTrendPoint[] {
  const data: QualityTrendPoint[] = []
  const now = new Date()

  for (let i = 0; i < days; i++) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
    const trendAdjust = trend === 'up' ? (i / days) * 10 : trend === 'down' ? -(i / days) * 10 : 0
    const rate = Math.min(100, Math.max(0, baseRate + (Math.random() - 0.5) * variance + trendAdjust))
    const total = Math.floor(15 + Math.random() * 20)
    const accepted = Math.floor(total * (rate / 100))

    data.push({
      date: date.toISOString().split('T')[0],
      acceptance_rate: Math.round(rate),
      total,
      accepted,
      rejected: total - accepted,
    })
  }

  return data
}

const highQualityData = generateTrendData(14, 88, 8, 'stable')
const mediumQualityData = generateTrendData(14, 68, 12, 'stable')
const lowQualityData = generateTrendData(14, 48, 15, 'stable')
const improvingData = generateTrendData(14, 75, 10, 'up')
const decliningData = generateTrendData(14, 75, 10, 'down')

const meta = {
  title: 'Analytics/QualityTrendChart',
  component: QualityTrendChart,
  parameters: {
    layout: 'padded',
    backgrounds: { default: 'dark' },
    docs: {
      description: {
        component:
          'Acceptance rate trend visualization using Recharts AreaChart. Shows daily acceptance rate with semantic coloring based on current performance.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    data: {
      control: 'object',
      description: 'Array of daily quality trend data points',
    },
  },
} satisfies Meta<typeof QualityTrendChart>

export default meta
type Story = StoryObj<typeof meta>

export const HighQuality: Story = {
  name: 'High Quality (Emerald)',
  parameters: {
    docs: {
      description: {
        story: 'When acceptance rate is 80%+, chart uses emerald accent color.',
      },
    },
  },
  args: {
    data: highQualityData,
  },
}

export const MediumQuality: Story = {
  name: 'Medium Quality (Amber)',
  parameters: {
    docs: {
      description: {
        story: 'When acceptance rate is 60-79%, chart uses amber accent color.',
      },
    },
  },
  args: {
    data: mediumQualityData,
  },
}

export const LowQuality: Story = {
  name: 'Low Quality (Red)',
  parameters: {
    docs: {
      description: {
        story: 'When acceptance rate is below 60%, chart uses red accent color.',
      },
    },
  },
  args: {
    data: lowQualityData,
  },
}

export const ImprovingTrend: Story = {
  name: 'Improving Trend',
  parameters: {
    docs: {
      description: {
        story: 'Shows insight footer indicating quality is improving over the period.',
      },
    },
  },
  args: {
    data: improvingData,
  },
}

export const DecliningTrend: Story = {
  name: 'Declining Trend',
  parameters: {
    docs: {
      description: {
        story: 'Shows insight footer indicating quality is declining over the period.',
      },
    },
  },
  args: {
    data: decliningData,
  },
}

export const SevenDays: Story = {
  name: '7 Day Range',
  args: {
    data: generateTrendData(7, 82, 10),
  },
}

export const ThirtyDays: Story = {
  name: '30 Day Range',
  args: {
    data: generateTrendData(30, 76, 12),
  },
}

export const MinimalData: Story = {
  name: 'Minimal Data (2 points)',
  args: {
    data: generateTrendData(2, 80, 5),
  },
}

export const Empty: Story = {
  name: 'Empty State',
  parameters: {
    docs: {
      description: {
        story: 'Shows empty state when no trend data is available.',
      },
    },
  },
  args: {
    data: [],
  },
}

export const AllQualities: Story = {
  name: 'Quality Comparison',
  args: {
    data: highQualityData,
  },
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Stack gap={4}>
      <QualityTrendChart data={highQualityData} />
      <QualityTrendChart data={mediumQualityData} />
      <QualityTrendChart data={lowQualityData} />
    </Stack>
  ),
}

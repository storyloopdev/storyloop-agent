import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FieldBreakdownChart } from '@/app/(app)/(main)/analytics/_components/field-breakdown-chart'
import type { FieldBreakdown } from '@/lib/api/analytics'
import { Stack } from '@/components/layout'

const highQualityData: FieldBreakdown[] = [
  { field_type: 'TITLE', accepted: 85, rejected: 7, total: 92, acceptance_rate: 92 },
  { field_type: 'DESCRIPTION', accepted: 78, rejected: 12, total: 90, acceptance_rate: 87 },
  { field_type: 'ACCEPTANCE_CRITERIA', accepted: 65, rejected: 13, total: 78, acceptance_rate: 83 },
]

const mixedQualityData: FieldBreakdown[] = [
  { field_type: 'TITLE', accepted: 72, rejected: 8, total: 80, acceptance_rate: 90 },
  { field_type: 'DESCRIPTION', accepted: 54, rejected: 21, total: 75, acceptance_rate: 72 },
  { field_type: 'ACCEPTANCE_CRITERIA', accepted: 38, rejected: 32, total: 70, acceptance_rate: 54 },
]

const lowQualityData: FieldBreakdown[] = [
  { field_type: 'TITLE', accepted: 45, rejected: 15, total: 60, acceptance_rate: 75 },
  { field_type: 'DESCRIPTION', accepted: 28, rejected: 22, total: 50, acceptance_rate: 56 },
  { field_type: 'ACCEPTANCE_CRITERIA', accepted: 18, rejected: 27, total: 45, acceptance_rate: 40 },
]

const unevenVolumeData: FieldBreakdown[] = [
  { field_type: 'TITLE', accepted: 180, rejected: 20, total: 200, acceptance_rate: 90 },
  { field_type: 'DESCRIPTION', accepted: 45, rejected: 5, total: 50, acceptance_rate: 90 },
  { field_type: 'ACCEPTANCE_CRITERIA', accepted: 9, rejected: 1, total: 10, acceptance_rate: 90 },
]

const singleFieldData: FieldBreakdown[] = [
  { field_type: 'TITLE', accepted: 85, rejected: 15, total: 100, acceptance_rate: 85 },
]

const meta = {
  title: 'Analytics/FieldBreakdownChart',
  component: FieldBreakdownChart,
  parameters: {
    layout: 'padded',
    backgrounds: { default: 'dark' },
    docs: {
      description: {
        component:
          'Quality breakdown by field type using horizontal bar visualization. Shows acceptance rate per field with semantic coloring.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    data: {
      control: 'object',
      description: 'Array of field breakdown data',
    },
  },
} satisfies Meta<typeof FieldBreakdownChart>

export default meta
type Story = StoryObj<typeof meta>

export const HighQuality: Story = {
  name: 'High Quality (All Fields)',
  parameters: {
    docs: {
      description: {
        story: 'All fields performing well with 80%+ acceptance rates (emerald).',
      },
    },
  },
  args: {
    data: highQualityData,
  },
}

export const MixedQuality: Story = {
  name: 'Mixed Quality',
  parameters: {
    docs: {
      description: {
        story: 'Mix of quality levels: Title (emerald), Description (amber), Acceptance Criteria (red).',
      },
    },
  },
  args: {
    data: mixedQualityData,
  },
}

export const LowQuality: Story = {
  name: 'Low Quality',
  parameters: {
    docs: {
      description: {
        story: 'All fields need improvement with rates below 80%.',
      },
    },
  },
  args: {
    data: lowQualityData,
  },
}

export const UnevenVolume: Story = {
  name: 'Uneven Volume Distribution',
  parameters: {
    docs: {
      description: {
        story: 'Shows how bar widths reflect relative volume. Title has most reviews.',
      },
    },
  },
  args: {
    data: unevenVolumeData,
  },
}

export const SingleField: Story = {
  name: 'Single Field',
  args: {
    data: singleFieldData,
  },
}

export const TwoFields: Story = {
  name: 'Two Fields',
  args: {
    data: [
      { field_type: 'TITLE', accepted: 72, rejected: 8, total: 80, acceptance_rate: 90 },
      { field_type: 'DESCRIPTION', accepted: 54, rejected: 16, total: 70, acceptance_rate: 77 },
    ],
  },
}

export const Empty: Story = {
  name: 'Empty State',
  parameters: {
    docs: {
      description: {
        story: 'Shows empty state when no field data is available.',
      },
    },
  },
  args: {
    data: [],
  },
}

export const AllVariations: Story = {
  name: 'Quality Comparison',
  args: {
    data: highQualityData,
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <Stack gap={4}>
      <FieldBreakdownChart data={highQualityData} />
      <FieldBreakdownChart data={mixedQualityData} />
      <FieldBreakdownChart data={lowQualityData} />
    </Stack>
  ),
}

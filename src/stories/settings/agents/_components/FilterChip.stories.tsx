import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { FilterChip, FilterChipGroup } from '@/app/(app)/settings/agents/_components/filter-chip'
import { Stack, Inline } from '@/components/layout'

const meta = {
  title: 'Settings/Agents/FilterChip',
  component: FilterChip,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Gmail/Linear style filter chip for search refinement. Used to narrow down search results by selecting specific categories or types.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Display label for the chip',
    },
    count: {
      control: 'number',
      description: 'Optional count badge showing number of items',
    },
    isActive: {
      control: 'boolean',
      description: 'Whether chip is currently selected',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
    size: {
      control: 'select',
      options: ['sm', 'md'],
      description: 'Size variant',
    },
    variant: {
      control: 'select',
      options: ['default', 'muted'],
      description: 'Visual variant',
    },
  },
} satisfies Meta<typeof FilterChip>

export default meta
type Story = StoryObj<typeof FilterChip>

// Basic examples
export const Default: Story = {
  args: {
    label: 'Task Started',
    count: 15,
  },
}

export const Active: Story = {
  args: {
    label: 'Heartbeat',
    count: 42,
    isActive: true,
  },
}

export const WithoutCount: Story = {
  args: {
    label: 'Error',
    isActive: false,
  },
}

export const Dismissible: Story = {
  args: {
    label: 'Task Failed',
    count: 8,
    isActive: true,
    onDismiss: () => console.log('Dismissed'),
  },
}

export const Disabled: Story = {
  args: {
    label: 'Disabled',
    count: 5,
    disabled: true,
  },
}

// Size variants
export const SmallSize: Story = {
  args: {
    label: 'Small Chip',
    count: 12,
    size: 'sm',
  },
}

export const MediumSize: Story = {
  args: {
    label: 'Medium Chip',
    count: 24,
    size: 'md',
  },
}

// Visual variants
export const MutedVariant: Story = {
  args: {
    label: 'Muted',
    count: 7,
    variant: 'muted',
  },
}

export const MutedActive: Story = {
  args: {
    label: 'Muted Active',
    count: 7,
    variant: 'muted',
    isActive: true,
  },
}

// All states comparison
export const AllStates: Story = {
  render: () => (
    <Stack gap={4}>
      <div>
        <p className="text-xs text-neutral-500 mb-2">Default Variant - Clean, flat design</p>
        <Inline gap={2}>
          <FilterChip label="Inactive" count={10} />
          <FilterChip label="Active" count={15} isActive />
          <FilterChip label="Dismissible" count={8} isActive onDismiss={() => {}} />
          <FilterChip label="Disabled" count={5} disabled />
        </Inline>
      </div>
      <div>
        <p className="text-xs text-neutral-500 mb-2">Muted Variant - Subtle background</p>
        <Inline gap={2}>
          <FilterChip label="Inactive" count={10} variant="muted" />
          <FilterChip label="Active" count={15} variant="muted" isActive />
          <FilterChip label="Dismissible" count={8} variant="muted" isActive onDismiss={() => {}} />
          <FilterChip label="Disabled" count={5} variant="muted" disabled />
        </Inline>
      </div>
    </Stack>
  ),
}

// All sizes comparison
export const AllSizes: Story = {
  render: () => (
    <Inline gap={3} align="center">
      <FilterChip label="Small" count={12} size="sm" />
      <FilterChip label="Medium" count={24} size="md" />
    </Inline>
  ),
}

// Interactive group example
export const InteractiveGroup: Story = {
  render: function InteractiveGroupStory() {
    const [selected, setSelected] = useState<string | null>(null)

    const chips = [
      { type: 'heartbeat', count: 156 },
      { type: 'task_started', count: 42 },
      { type: 'task_completed', count: 38 },
      { type: 'task_failed', count: 12 },
      { type: 'error', count: 5 },
    ]

    const formatLabel = (type: string) =>
      type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

    return (
      <Stack gap={3}>
        <p className="text-sm text-neutral-600">
          Search results: <strong>253</strong> for &quot;timeout&quot;
          {selected && (
            <span className="text-neutral-400"> in {formatLabel(selected)}</span>
          )}
        </p>
        <FilterChipGroup>
          {chips.map(({ type, count }) => (
            <FilterChip
              key={type}
              label={formatLabel(type)}
              count={count}
              isActive={selected === type}
              onClick={() => setSelected(s => s === type ? null : type)}
            />
          ))}
        </FilterChipGroup>
      </Stack>
    )
  },
}

// Log viewer realistic example
export const LogViewerExample: Story = {
  render: function LogViewerExampleStory() {
    const [selected, setSelected] = useState<string | null>('task_failed')

    const facets = [
      { type: 'heartbeat', count: 89 },
      { type: 'task_started', count: 23 },
      { type: 'task_completed', count: 19 },
      { type: 'task_failed', count: 7 },
      { type: 'config_updated', count: 3 },
    ]

    const formatLabel = (type: string) =>
      type.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')

    return (
      <div className="bg-neutral-50 p-4 rounded-lg w-[500px]">
        <Stack gap={2}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500">
              141 results for &quot;connection&quot;
              {selected && (
                <span className="text-neutral-400"> in {formatLabel(selected)}</span>
              )}
            </span>
            <button
              className="text-xs text-blue-600 hover:text-blue-700"
              onClick={() => setSelected(null)}
            >
              Clear filter
            </button>
          </div>
          <FilterChipGroup>
            {facets.map(({ type, count }) => (
              <FilterChip
                key={type}
                label={formatLabel(type)}
                count={count}
                isActive={selected === type}
                onClick={() => setSelected(s => s === type ? null : type)}
              />
            ))}
          </FilterChipGroup>
        </Stack>
      </div>
    )
  },
}

// With FilterChipGroup label
export const GroupWithLabel: Story = {
  render: () => (
    <FilterChipGroup label="Filter by:">
      <FilterChip label="Events" count={45} />
      <FilterChip label="Logs" count={128} isActive />
      <FilterChip label="Errors" count={7} />
    </FilterChipGroup>
  ),
}

// Large count formatting
export const LargeNumbers: Story = {
  render: () => (
    <Inline gap={2}>
      <FilterChip label="Small" count={5} />
      <FilterChip label="Medium" count={150} />
      <FilterChip label="Large" count={1234} />
      <FilterChip label="Very Large" count={12345} />
    </Inline>
  ),
}

// Long label truncation
export const LongLabels: Story = {
  render: () => (
    <Stack gap={2}>
      <FilterChip label="Short" count={5} />
      <FilterChip label="Medium Length Label" count={10} />
      <FilterChip label="This Is A Very Long Label That Should Truncate" count={15} />
    </Stack>
  ),
}

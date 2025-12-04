import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { SegmentedControl } from '@/components/segmented-control'

const meta = {
  title: 'Components/Form/SegmentedControl',
  component: SegmentedControl,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A segmented button control for selecting between mutually exclusive options. Similar to a button group but with pill-style selection indicator.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    options: {
      control: 'object',
      description: 'Array of options with value and label',
    },
    value: {
      control: 'text',
      description: 'Currently selected value',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the control is disabled',
    },
  },
} satisfies Meta<typeof SegmentedControl>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Basic two-option segmented control.
 */
export const TwoOptions: Story = {
  args: {
    options: [
      { value: 'under', label: 'Under' },
      { value: 'equals', label: 'Equals' },
    ],
    value: 'under',
    onChange: () => {},
  },
}

/**
 * Three options for filter controls.
 */
export const ThreeOptions: Story = {
  args: {
    options: [
      { value: 'all', label: 'All' },
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
    ],
    value: 'all',
    onChange: () => {},
  },
}

/**
 * Multiple filter options like log levels.
 */
export const FiveOptions: Story = {
  args: {
    options: [
      { value: 'all', label: 'All' },
      { value: 'debug', label: 'Debug' },
      { value: 'info', label: 'Info' },
      { value: 'warn', label: 'Warn' },
      { value: 'error', label: 'Error' },
    ],
    value: 'all',
    onChange: () => {},
  },
}

/**
 * Disabled state.
 */
export const Disabled: Story = {
  args: {
    options: [
      { value: 'under', label: 'Under' },
      { value: 'equals', label: 'Equals' },
    ],
    value: 'under',
    onChange: () => {},
    disabled: true,
  },
}

/**
 * Interactive example with state management.
 */
export const Interactive: Story = {
  args: {
    options: [
      { value: 'all', label: 'All' },
      { value: 'events', label: 'Events' },
      { value: 'logs', label: 'Logs' },
    ],
    value: 'all',
    onChange: () => {},
  },
  render: (args) => {
    const [value, setValue] = useState(args.value)
    return (
      <div className="space-y-4">
        <SegmentedControl
          {...args}
          value={value}
          onChange={setValue}
        />
        <p className="text-sm text-muted-foreground">Selected: {value}</p>
      </div>
    )
  },
}

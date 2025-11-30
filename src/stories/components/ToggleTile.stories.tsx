import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { ToggleTile } from '@/components/toggle-tile'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Components/ToggleTile',
  component: ToggleTile,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Large toggle buttons for feature selection. Used for onboarding flows and settings where users choose between options.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    checked: {
      control: 'boolean',
      description: 'Whether the tile is selected',
    },
    title: {
      control: 'text',
      description: 'Main tile text',
    },
    description: {
      control: 'text',
      description: 'Supporting description',
    },
  },
} satisfies Meta<typeof ToggleTile>

export default meta
type Story = StoryObj<typeof meta>

export const Unchecked: Story = {
  args: {
    checked: false,
    title: 'Enable notifications',
    description: 'Receive alerts when new items need review.',
  },
}

export const Checked: Story = {
  args: {
    checked: true,
    title: 'Enable notifications',
    description: 'Receive alerts when new items need review.',
  },
}

export const TitleOnly: Story = {
  args: {
    checked: false,
    title: 'Dark mode',
  },
}

/**
 * Interactive toggle demonstrating state changes.
 */
export const Interactive: Story = {
  args: {
    checked: false,
    title: 'Interactive tile',
    description: 'Click to toggle state.',
  },
  render: function InteractiveTile() {
    const [checked, setChecked] = useState(false)
    return (
      <div className="w-80">
        <ToggleTile
          checked={checked}
          title="Enable auto-sync"
          description="Automatically sync work items every 8 hours."
          onClick={() => setChecked(!checked)}
        />
      </div>
    )
  },
}

/**
 * Multiple tiles for option selection (single-select pattern).
 */
export const OptionSelection: Story = {
  args: {
    checked: false,
    title: 'Option',
  },
  render: function OptionSelectionExample() {
    const [selected, setSelected] = useState<string>('manual')
    return (
      <Stack gap={3} className="w-80">
        <ToggleTile
          checked={selected === 'manual'}
          title="Manual sync"
          description="Trigger sync manually when needed."
          onClick={() => setSelected('manual')}
        />
        <ToggleTile
          checked={selected === 'scheduled'}
          title="Scheduled sync"
          description="Sync automatically on a schedule."
          onClick={() => setSelected('scheduled')}
        />
        <ToggleTile
          checked={selected === 'realtime'}
          title="Real-time sync"
          description="Sync immediately when changes occur."
          onClick={() => setSelected('realtime')}
        />
      </Stack>
    )
  },
}

/**
 * Multi-select pattern for feature toggles.
 */
export const MultiSelect: Story = {
  args: {
    checked: false,
    title: 'Feature',
  },
  render: function MultiSelectExample() {
    const [features, setFeatures] = useState<Set<string>>(new Set(['title']))

    const toggle = (feature: string) => {
      const next = new Set(features)
      if (next.has(feature)) {
        next.delete(feature)
      } else {
        next.add(feature)
      }
      setFeatures(next)
    }

    return (
      <Stack gap={3} className="w-80">
        <ToggleTile
          checked={features.has('title')}
          title="Review titles"
          description="Include work item titles in review queue."
          onClick={() => toggle('title')}
        />
        <ToggleTile
          checked={features.has('description')}
          title="Review descriptions"
          description="Include work item descriptions."
          onClick={() => toggle('description')}
        />
        <ToggleTile
          checked={features.has('acceptance')}
          title="Review acceptance criteria"
          description="Include acceptance criteria fields."
          onClick={() => toggle('acceptance')}
        />
      </Stack>
    )
  },
}

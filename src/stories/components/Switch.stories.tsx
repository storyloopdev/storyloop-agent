import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { Switch } from '@/components/switch'
import { Stack, Inline } from '@/components/layout'

const meta = {
  title: 'Components/Form/Switch',
  component: Switch,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Toggle switch for binary on/off settings. Built with accessibility in mind with proper ARIA attributes.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    checked: {
      control: 'boolean',
      description: 'Whether the switch is on',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the switch is disabled',
    },
  },
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = {
  args: {
    checked: false,
  },
}

export const On: Story = {
  args: {
    checked: true,
  },
}

export const Disabled: Story = {
  args: {
    checked: false,
    disabled: true,
  },
}

export const DisabledOn: Story = {
  args: {
    checked: true,
    disabled: true,
  },
}

/**
 * Interactive switch demonstrating state changes.
 */
export const Interactive: Story = {
  args: {
    checked: false,
  },
  render: function InteractiveSwitch() {
    const [checked, setChecked] = useState(false)
    return (
      <Inline gap={3} align="center">
        <Switch checked={checked} onCheckedChange={setChecked} />
        <span className="text-sm text-muted-foreground">
          {checked ? 'Enabled' : 'Disabled'}
        </span>
      </Inline>
    )
  },
}

/**
 * Switch with label pattern commonly used in settings.
 */
export const WithLabel: Story = {
  args: {
    checked: false,
  },
  render: function SwitchWithLabel() {
    const [checked, setChecked] = useState(true)
    return (
      <label className="flex items-center justify-between gap-8 cursor-pointer">
        <div className="space-y-0.5">
          <div className="text-sm font-medium">Enable notifications</div>
          <div className="text-xs text-muted-foreground">
            Receive alerts when new items need review
          </div>
        </div>
        <Switch checked={checked} onCheckedChange={setChecked} />
      </label>
    )
  },
}

/**
 * Multiple switches in a settings list.
 */
export const SettingsList: Story = {
  args: {
    checked: false,
  },
  render: function SettingsListExample() {
    const [settings, setSettings] = useState({
      autoSync: true,
      notifications: false,
      darkMode: false,
    })

    const toggle = (key: keyof typeof settings) => {
      setSettings((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    return (
      <Stack gap={4} className="w-80">
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm">Auto-sync enabled</span>
          <Switch
            checked={settings.autoSync}
            onCheckedChange={() => toggle('autoSync')}
          />
        </label>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm">Push notifications</span>
          <Switch
            checked={settings.notifications}
            onCheckedChange={() => toggle('notifications')}
          />
        </label>
        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm">Dark mode</span>
          <Switch
            checked={settings.darkMode}
            onCheckedChange={() => toggle('darkMode')}
          />
        </label>
      </Stack>
    )
  },
}

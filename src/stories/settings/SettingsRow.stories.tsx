import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { Switch } from '@/components/switch'

const meta = {
  title: 'Settings/SettingsRow',
  component: SettingsRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Two-column settings row following Linear design patterns. Label/description on the left, control on the right. Use `fullWidth` prop for complex controls that need more space.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    label: {
      control: 'text',
      description: 'Label text displayed on the left',
    },
    description: {
      control: 'text',
      description: 'Optional description below the label',
    },
    fullWidth: {
      control: 'boolean',
      description: 'When true, content spans full width below the label',
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-2xl border border-dashed border-border/50 rounded-lg p-4">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SettingsRow>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    label: 'Organization',
    children: <Input placeholder="your-organization" />,
  },
}

export const WithDescription: Story = {
  args: {
    label: 'Organization',
    description: (
      <>
        From https://dev.azure.com/<span className="font-medium">your-org</span>
      </>
    ),
    children: <Input placeholder="your-organization" />,
  },
}

export const FullWidth: Story = {
  args: {
    label: 'Work item types',
    fullWidth: true,
    children: (
      <div className="flex flex-wrap gap-2">
        <span className="px-2 py-1 text-xs bg-muted rounded">User Story</span>
        <span className="px-2 py-1 text-xs bg-muted rounded">Bug</span>
        <span className="px-2 py-1 text-xs bg-muted rounded">Task</span>
        <span className="px-2 py-1 text-xs bg-muted rounded">Feature</span>
      </div>
    ),
  },
}

export const FullWidthWithDescription: Story = {
  args: {
    label: 'Area paths',
    description: 'Select which area paths to include in sync',
    fullWidth: true,
    children: (
      <div className="space-y-2">
        <div className="flex items-center gap-2 p-2 rounded border bg-muted/50">
          <span className="text-sm">Project/Team A</span>
        </div>
        <div className="flex items-center gap-2 p-2 rounded border bg-muted/50">
          <span className="text-sm">Project/Team B</span>
        </div>
      </div>
    ),
  },
}

export const ActionButtons: Story = {
  args: {
    label: '',
    fullWidth: true,
    children: (
      <div className="flex justify-end gap-3">
        <Button variant="outline" size="sm">
          Test connection
        </Button>
        <Button size="sm">Save</Button>
      </div>
    ),
  },
}

export const WithSwitch: Story = {
  args: {
    label: 'Enable notifications',
    children: null,
  },
  render: function WithSwitchExample() {
    const [enabled, setEnabled] = useState(false)
    return (
      <SettingsRow
        label="Enable notifications"
        description="Receive email notifications for review activity"
      >
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </SettingsRow>
    )
  },
}

export const SettingsForm: Story = {
  args: {
    label: 'Settings Form',
    children: null,
  },
  render: () => (
    <div>
      <SettingsRow
        label="Organization"
        description={
          <>
            From https://dev.azure.com/<span className="font-medium">your-org</span>
          </>
        }
      >
        <Input placeholder="your-organization" />
      </SettingsRow>

      <SettingsRow label="Project">
        <Input placeholder="MyProject" />
      </SettingsRow>

      <SettingsRow
        label="Personal access token"
        description="Leave blank to keep saved token"
      >
        <Input type="password" placeholder="••••••••••" />
      </SettingsRow>

      <SettingsRow label="" fullWidth>
        <div className="flex justify-end gap-3">
          <Button variant="outline" size="sm">
            Test connection
          </Button>
          <Button size="sm">Save</Button>
        </div>
      </SettingsRow>
    </div>
  ),
}

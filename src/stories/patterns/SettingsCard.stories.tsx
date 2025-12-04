import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { Switch } from '@/components/switch'

const meta = {
  title: 'Settings/SettingsCard',
  component: SettingsCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Container for grouped settings following Linear design patterns. Subtle bordered container with optional section header above. Typically contains SettingsRow components.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'Optional section title displayed above the card',
    },
    description: {
      control: 'text',
      description: 'Optional description below the title',
    },
    id: {
      control: 'text',
      description: 'Optional id for scroll anchoring',
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-2xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SettingsCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: (
      <div className="py-4 text-sm text-muted-foreground">
        Card content goes here. Typically contains SettingsRow components.
      </div>
    ),
  },
}

export const WithTitle: Story = {
  args: {
    title: 'Connection',
    children: (
      <div className="py-4 text-sm text-muted-foreground">
        Card content with a title header above.
      </div>
    ),
  },
}

export const WithTitleAndDescription: Story = {
  args: {
    title: 'Connection',
    description: 'Configure your Azure DevOps organization and authentication.',
    children: (
      <div className="py-4 text-sm text-muted-foreground">
        Card content with both title and description.
      </div>
    ),
  },
}

export const ComposedWithRows: Story = {
  args: {
    children: null,
  },
  render: function ComposedWithRowsExample() {
    const [syncEnabled, setSyncEnabled] = useState(false)
    return (
      <SettingsCard>
        <SettingsRow label="Organization">
          <Input placeholder="your-organization" />
        </SettingsRow>
        <SettingsRow label="Project">
          <Input placeholder="MyProject" />
        </SettingsRow>
        <SettingsRow label="Enable sync">
          <Switch checked={syncEnabled} onCheckedChange={setSyncEnabled} />
        </SettingsRow>
      </SettingsCard>
    )
  },
}

export const ConnectionForm: Story = {
  args: {
    children: (
      <>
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
      </>
    ),
  },
}

export const FullWidthContent: Story = {
  args: {
    children: (
      <>
        <SettingsRow
          label="Work item types"
          description="Select which work item types to include in reviews"
          fullWidth
        >
          <div className="flex flex-wrap gap-2">
            <span className="px-2 py-1 text-xs bg-primary/10 text-primary rounded">
              User Story
            </span>
            <span className="px-2 py-1 text-xs bg-primary/10 text-primary rounded">
              Bug
            </span>
            <span className="px-2 py-1 text-xs bg-muted text-muted-foreground rounded">
              Task
            </span>
            <span className="px-2 py-1 text-xs bg-muted text-muted-foreground rounded">
              Feature
            </span>
          </div>
        </SettingsRow>

        <SettingsRow label="Area paths" fullWidth>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2 rounded border bg-muted/50">
              <span className="text-sm">Project/Team Alpha</span>
              <Button variant="ghost" size="sm">
                Remove
              </Button>
            </div>
            <div className="flex items-center justify-between p-2 rounded border bg-muted/50">
              <span className="text-sm">Project/Team Beta</span>
              <Button variant="ghost" size="sm">
                Remove
              </Button>
            </div>
          </div>
        </SettingsRow>
      </>
    ),
  },
}

export const WithScrollAnchor: Story = {
  args: {
    id: 'connection-section',
    title: 'Connection',
    description: 'This card can be scrolled to via #connection-section',
    children: (
      <SettingsRow label="Organization">
        <Input placeholder="your-organization" />
      </SettingsRow>
    ),
  },
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { SettingsSection } from '@/app/(app)/settings/_components/settings-section'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { Switch } from '@/components/switch'

const meta = {
  title: 'Settings/SettingsSection',
  component: SettingsSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Borderless section component for settings pages. Uses subtle dividers instead of heavy card borders, following Linear\'s design approach. Alternative to SettingsCard for more minimal layouts.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    noBorder: {
      control: 'boolean',
      description: 'Omit the bottom border (useful for last section)',
    },
  },
  decorators: [
    (Story) => (
      <div className="w-[600px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SettingsSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    id: 'general',
    title: 'General Settings',
    description: 'Configure basic application settings.',
    children: (
      <Stack gap={4}>
        <Input placeholder="Application name" defaultValue="My App" />
        <Input placeholder="Description" defaultValue="A great application" />
      </Stack>
    ),
  },
}

export const WithoutDescription: Story = {
  args: {
    id: 'notifications',
    title: 'Notifications',
    children: null,
  },
  render: function WithoutDescriptionExample() {
    const [emailEnabled, setEmailEnabled] = useState(true)
    const [pushEnabled, setPushEnabled] = useState(false)
    return (
      <SettingsSection id="notifications" title="Notifications">
        <Stack gap={4}>
          <div className="flex items-center justify-between">
            <Text>Email notifications</Text>
            <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
          </div>
          <div className="flex items-center justify-between">
            <Text>Push notifications</Text>
            <Switch checked={pushEnabled} onCheckedChange={setPushEnabled} />
          </div>
        </Stack>
      </SettingsSection>
    )
  },
}

export const NoBorder: Story = {
  args: {
    id: 'danger',
    title: 'Danger Zone',
    description: 'Irreversible actions. Proceed with caution.',
    noBorder: true,
    children: (
      <Button variant="destructive">Delete Account</Button>
    ),
  },
}

/**
 * Multiple sections stacked together demonstrate the divider pattern.
 * The last section uses noBorder to avoid a trailing divider.
 */
export const MultipleSections: Story = {
  args: {
    id: 'multiple',
    title: 'Multiple',
    children: null,
  },
  render: function MultipleSectionsExample() {
    const [darkMode, setDarkMode] = useState(false)
    const [compactView, setCompactView] = useState(true)
    return (
      <Stack gap={0}>
        <SettingsSection
          id="profile"
          title="Profile"
          description="Manage your public profile information."
        >
          <Stack gap={4}>
            <Input placeholder="Display name" defaultValue="John Doe" />
            <Input placeholder="Username" defaultValue="johndoe" />
          </Stack>
        </SettingsSection>

        <SettingsSection
          id="preferences"
          title="Preferences"
          description="Customize your experience."
        >
          <Stack gap={4}>
            <div className="flex items-center justify-between">
              <Stack gap={1}>
                <Text>Dark mode</Text>
                <Text variant="muted">Use dark theme</Text>
              </Stack>
              <Switch checked={darkMode} onCheckedChange={setDarkMode} />
            </div>
            <div className="flex items-center justify-between">
              <Stack gap={1}>
                <Text>Compact view</Text>
                <Text variant="muted">Show more items per page</Text>
              </Stack>
              <Switch checked={compactView} onCheckedChange={setCompactView} />
            </div>
          </Stack>
        </SettingsSection>

        <SettingsSection
          id="danger"
          title="Danger Zone"
          description="These actions cannot be undone."
          noBorder
        >
          <Button variant="destructive">Delete Workspace</Button>
        </SettingsSection>
      </Stack>
    )
  },
}

/**
 * Comparison between SettingsSection (borderless) and SettingsCard (bordered).
 * Use SettingsSection for more minimal, Linear-style layouts.
 */
export const UsageGuidelines: Story = {
  args: {
    id: 'guidelines',
    title: 'Guidelines',
    children: null,
  },
  render: () => (
    <Stack gap={6}>
      <Text variant="muted">
        SettingsSection uses subtle bottom borders to separate content sections.
        This creates a lighter, more minimal appearance compared to SettingsCard.
        Use for settings pages with multiple logical sections.
      </Text>
      <SettingsSection
        id="example"
        title="Example Section"
        description="This section has a subtle bottom border."
      >
        <Text>Content goes here. The border appears below this section.</Text>
      </SettingsSection>
      <Text variant="muted">
        Use noBorder=true on the last section to avoid a trailing divider.
      </Text>
    </Stack>
  ),
}

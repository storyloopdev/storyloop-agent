import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { FormSection } from '@/app/(onboarding)/onboarding/_components/form-section'
import { Stack } from '@/components/layout'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { Switch } from '@/components/switch'
import { Text } from '@/components/typography'

const meta = {
  title: 'Onboarding/FormSection',
  component: FormSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Form grouping component with title and optional description. Uses Card typography styles for consistent headings. Useful for organizing related form fields.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'The section title',
    },
    description: {
      control: 'text',
      description: 'Optional description below the title',
    },
  },
  decorators: [
    (Story) => (
      <div className="w-[500px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FormSection>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Connection Details',
    description: 'Enter your Azure DevOps connection information.',
    children: (
      <Stack gap={4}>
        <Input placeholder="Organization URL" />
        <Input placeholder="Project name" />
      </Stack>
    ),
  },
}

export const WithoutDescription: Story = {
  args: {
    title: 'Authentication',
    children: (
      <Stack gap={4}>
        <Input type="password" placeholder="Personal Access Token" />
      </Stack>
    ),
  },
}

export const WithSwitch: Story = {
  args: {
    title: 'Notification Preferences',
    children: null,
  },
  render: function WithSwitchExample() {
    const [emailEnabled, setEmailEnabled] = useState(true)
    const [slackEnabled, setSlackEnabled] = useState(false)
    return (
      <FormSection
        title="Notification Preferences"
        description="Choose how you want to be notified."
      >
        <Stack gap={4}>
          <div className="flex items-center justify-between">
            <Text>Email notifications</Text>
            <Switch checked={emailEnabled} onCheckedChange={setEmailEnabled} />
          </div>
          <div className="flex items-center justify-between">
            <Text>Slack notifications</Text>
            <Switch checked={slackEnabled} onCheckedChange={setSlackEnabled} />
          </div>
        </Stack>
      </FormSection>
    )
  },
}

/**
 * Multiple FormSections can be stacked to organize complex forms.
 */
export const MultipleSections: Story = {
  args: {
    title: 'Multiple Sections',
    children: null,
  },
  render: function MultipleSectionsExample() {
    const [darkMode, setDarkMode] = useState(false)
    const [showTips, setShowTips] = useState(true)
    return (
      <Stack gap={8}>
        <FormSection
          title="Personal Information"
          description="Your basic account details."
        >
          <Stack gap={4}>
            <Input placeholder="Full name" defaultValue="John Doe" />
            <Input placeholder="Email" type="email" defaultValue="john@example.com" />
          </Stack>
        </FormSection>

        <FormSection
          title="Security"
          description="Manage your password and two-factor authentication."
        >
          <Stack gap={4}>
            <Input type="password" placeholder="Current password" />
            <Input type="password" placeholder="New password" />
            <Input type="password" placeholder="Confirm new password" />
          </Stack>
        </FormSection>

        <FormSection title="Preferences">
          <Stack gap={4}>
            <div className="flex items-center justify-between">
              <Text>Dark mode</Text>
              <Switch checked={darkMode} onCheckedChange={setDarkMode} />
            </div>
            <div className="flex items-center justify-between">
              <Text>Show tips</Text>
              <Switch checked={showTips} onCheckedChange={setShowTips} />
            </div>
          </Stack>
        </FormSection>

        <div className="flex justify-end">
          <Button>Save Changes</Button>
        </div>
      </Stack>
    )
  },
}

/**
 * FormSection inside a Card for more defined boundaries.
 */
export const InCardContext: Story = {
  args: {
    title: 'In Card Context',
    children: null,
  },
  render: () => (
    <div className="rounded-lg border bg-card p-6">
      <FormSection
        title="Workspace Settings"
        description="Configure your workspace preferences."
      >
        <Stack gap={4}>
          <Input placeholder="Workspace name" defaultValue="My Workspace" />
          <Input placeholder="Workspace URL" defaultValue="my-workspace" />
          <Button variant="outline" className="w-fit">
            Update Settings
          </Button>
        </Stack>
      </FormSection>
    </div>
  ),
}

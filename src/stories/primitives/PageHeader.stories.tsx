import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/button'
import { Plus, Settings } from 'lucide-react'

const meta = {
  title: 'Primitives/PageHeader',
  component: PageHeader,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Page header pattern for page and section titles with optional description and actions. Uses typography primitives internally.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    level: {
      control: 'select',
      options: ['page', 'section'],
      description: 'The heading level',
    },
    title: {
      control: 'text',
      description: 'The page or section title',
    },
    description: {
      control: 'text',
      description: 'Optional description text',
    },
  },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Settings',
    description: 'Manage your account settings and preferences.',
    level: 'page',
  },
}

export const PageLevel: Story = {
  args: {
    title: 'Azure DevOps',
    description: 'Configure your Azure DevOps connection and sync settings.',
    level: 'page',
  },
}

export const SectionLevel: Story = {
  args: {
    title: 'Connection Details',
    description: 'Your Azure DevOps organization and project settings.',
    level: 'section',
  },
}

export const WithActions: Story = {
  args: {
    title: 'Users',
    description: 'Manage workspace members and their roles.',
    level: 'page',
    actions: (
      <>
        <Button variant="outline" size="sm">
          <Settings className="h-4 w-4" />
          Settings
        </Button>
        <Button size="sm">
          <Plus className="h-4 w-4" />
          Invite User
        </Button>
      </>
    ),
  },
}

export const TitleOnly: Story = {
  args: {
    title: 'Quick Actions',
    level: 'section',
  },
}

export const WithSingleAction: Story = {
  args: {
    title: 'Workspaces',
    description: 'Switch between your workspaces.',
    level: 'page',
    actions: <Button size="sm">Create Workspace</Button>,
  },
}

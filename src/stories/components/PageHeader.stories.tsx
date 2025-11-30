import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/button'
import { Stack } from '@/components/layout'
import { Plus, Settings } from 'lucide-react'

const meta = {
  title: 'Components/PageHeader',
  component: PageHeader,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Page and section headers with title, optional description, and action slot. Used for consistent page layouts.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'The page or section title',
    },
    description: {
      control: 'text',
      description: 'Optional description text below the title',
    },
    level: {
      control: 'select',
      options: ['page', 'section'],
      description: 'Heading level: page for h1, section for h2',
    },
  },
} satisfies Meta<typeof PageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Settings',
    description: 'Manage your workspace configuration and preferences.',
  },
}

export const PageLevel: Story = {
  args: {
    title: 'Dashboard',
    description: 'Overview of your workspace activity and metrics.',
    level: 'page',
  },
}

export const SectionLevel: Story = {
  args: {
    title: 'Team Members',
    description: 'Manage who has access to this workspace.',
    level: 'section',
  },
}

export const WithAction: Story = {
  args: {
    title: 'API Keys',
    description: 'Generate and manage API keys for background workers.',
    actions: (
      <Button size="sm">
        <Plus className="h-4 w-4 mr-2" />
        Generate Key
      </Button>
    ),
  },
}

export const WithMultipleActions: Story = {
  args: {
    title: 'Workspace Settings',
    description: 'Configure your workspace preferences.',
    actions: (
      <>
        <Button variant="outline" size="sm">
          <Settings className="h-4 w-4 mr-2" />
          Advanced
        </Button>
        <Button size="sm">Save Changes</Button>
      </>
    ),
  },
}

export const TitleOnly: Story = {
  args: {
    title: 'Review Queue',
  },
}

/**
 * Comparison of page vs section level headers.
 */
export const LevelComparison: Story = {
  args: {
    title: 'Header',
  },
  render: () => (
    <Stack gap={8}>
      <PageHeader
        title="Page Level Header"
        description="This is an h1 heading used for main page titles."
        level="page"
      />
      <PageHeader
        title="Section Level Header"
        description="This is an h2 heading used for section titles."
        level="section"
      />
    </Stack>
  ),
}

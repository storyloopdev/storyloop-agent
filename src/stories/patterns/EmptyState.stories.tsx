import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { EmptyState } from '@/components/empty-state'
import { Inbox, Search, Users, FileText, Plus } from 'lucide-react'

const meta = {
  title: 'Patterns/EmptyState',
  component: EmptyState,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Empty state pattern for when there is no content to display. Supports icons, primary/secondary actions, and custom content.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'The main message',
    },
    description: {
      control: 'text',
      description: 'Supporting text',
    },
  },
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'No items found',
    description: 'Get started by creating your first item.',
    icon: <Inbox />,
    primaryAction: {
      label: 'Create Item',
      onClick: () => console.log('Create clicked'),
    },
  },
}

export const NoResults: Story = {
  args: {
    title: 'No results found',
    description: 'Try adjusting your search or filter to find what you\'re looking for.',
    icon: <Search />,
    primaryAction: {
      label: 'Clear Filters',
      onClick: () => console.log('Clear clicked'),
    },
  },
}

export const NoUsers: Story = {
  args: {
    title: 'No team members yet',
    description: 'Invite your team members to collaborate on this workspace.',
    icon: <Users />,
    primaryAction: {
      label: 'Invite Members',
      icon: <Plus className="h-4 w-4" />,
      onClick: () => console.log('Invite clicked'),
    },
    secondaryAction: {
      label: 'Learn More',
      href: '#',
    },
  },
}

export const NoCandidates: Story = {
  args: {
    title: 'No work items to review',
    description: (
      <>
        All caught up! Sync your Azure DevOps project to fetch new work items, or check back later.
      </>
    ),
    icon: <FileText />,
    primaryAction: {
      label: 'Sync Now',
      onClick: () => console.log('Sync clicked'),
    },
  },
}

export const WithSecondaryAction: Story = {
  args: {
    title: 'No documents',
    description: 'Upload documents to get started with your project.',
    icon: <FileText />,
    primaryAction: {
      label: 'Upload Document',
      onClick: () => console.log('Upload clicked'),
    },
    secondaryAction: {
      label: 'View Examples',
      onClick: () => console.log('Examples clicked'),
    },
  },
}

export const Minimal: Story = {
  args: {
    title: 'Nothing here yet',
    description: 'Check back later for updates.',
  },
}

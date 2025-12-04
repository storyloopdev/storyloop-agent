import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { EmptyState } from '@/components/empty-state'
import { Inbox, Users, Key, FileQuestion, Plus, Mail } from 'lucide-react'

const meta = {
  title: 'Components/Utility/EmptyState',
  component: EmptyState,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Display when a list or content area has no items. Supports icons, actions, and custom content.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'Main heading',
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
    title: 'No items yet',
    description: 'Get started by creating your first item.',
    icon: <Inbox />,
  },
}

export const WithPrimaryAction: Story = {
  args: {
    title: 'No API keys',
    description: 'Generate an API key to authenticate background workers with your workspace.',
    icon: <Key />,
    primaryAction: {
      label: 'Generate key',
      onClick: () => console.log('Generate clicked'),
      icon: <Plus className="h-4 w-4" />,
    },
  },
}

export const WithBothActions: Story = {
  args: {
    title: 'No team members',
    description: 'Invite colleagues to collaborate on this workspace.',
    icon: <Users />,
    primaryAction: {
      label: 'Invite member',
      onClick: () => console.log('Invite clicked'),
      icon: <Mail className="h-4 w-4" />,
    },
    secondaryAction: {
      label: 'Learn more',
      href: '#',
    },
  },
}

export const NoIcon: Story = {
  args: {
    title: 'No results found',
    description: 'Try adjusting your search or filter criteria.',
  },
}

/**
 * Used when candidates queue is empty after review.
 */
export const AllCaughtUp: Story = {
  args: {
    title: "You're all caught up!",
    description: 'All work items have been reviewed. Check back later for new items.',
    icon: <Inbox />,
  },
}

/**
 * Used when invitations table is empty.
 */
export const NoPendingInvitations: Story = {
  args: {
    title: 'No pending invitations',
    description: 'Invitations you send will appear here.',
    icon: <Mail />,
  },
}

/**
 * Error state variant showing how to guide users when something goes wrong.
 */
export const ErrorState: Story = {
  args: {
    title: 'Unable to load data',
    description: 'Something went wrong while fetching your items. Please try again.',
    icon: <FileQuestion />,
    primaryAction: {
      label: 'Retry',
      onClick: () => console.log('Retry clicked'),
    },
  },
}

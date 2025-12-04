import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Avatar } from '@/components/avatar'
import { Inline } from '@/components/layout'

const meta = {
  title: 'Components/Data Display/Avatar',
  component: Avatar,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Initials-based avatar with deterministic colors generated from username. Used in leaderboards, user lists, and profile displays.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    name: {
      control: 'text',
      description: 'Full name used to generate initials (first + last initial)',
    },
    username: {
      control: 'text',
      description: 'Username used as fallback for initials and to generate background color',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Avatar size variant',
    },
  },
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    name: 'Sarah Chen',
    username: 'sarahchen',
    size: 'md',
  },
}

export const Small: Story = {
  args: {
    name: 'Sarah Chen',
    username: 'sarahchen',
    size: 'sm',
  },
}

export const Medium: Story = {
  args: {
    name: 'Mike Torres',
    username: 'miketorres',
    size: 'md',
  },
}

export const Large: Story = {
  args: {
    name: 'Jen Kim',
    username: 'jenkim',
    size: 'lg',
  },
}

export const NoName: Story = {
  name: 'Fallback to Username',
  parameters: {
    docs: {
      description: {
        story: 'When name is null, initials are derived from the first two characters of the username.',
      },
    },
  },
  args: {
    name: null,
    username: 'anonymous123',
    size: 'md',
  },
}

export const SingleWordName: Story = {
  name: 'Single Word Name',
  parameters: {
    docs: {
      description: {
        story: 'For single-word names, the first two characters are used as initials.',
      },
    },
  },
  args: {
    name: 'Madonna',
    username: 'madonna',
    size: 'md',
  },
}

export const ColorVariants: Story = {
  name: 'Deterministic Colors',
  parameters: {
    docs: {
      description: {
        story: 'Background color is deterministically generated from username, ensuring consistent colors across the app.',
      },
    },
  },
  render: () => (
    <Inline gap={3}>
      {['alice', 'bob', 'charlie', 'diana', 'eve', 'frank', 'grace', 'henry'].map((username) => (
        <Avatar key={username} name={null} username={username} size="md" />
      ))}
    </Inline>
  ),
}

export const AllSizes: Story = {
  render: () => (
    <Inline gap={4} align="center">
      <Avatar name="Sarah Chen" username="sarahchen" size="sm" />
      <Avatar name="Sarah Chen" username="sarahchen" size="md" />
      <Avatar name="Sarah Chen" username="sarahchen" size="lg" />
    </Inline>
  ),
}

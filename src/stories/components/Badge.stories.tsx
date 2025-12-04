import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Badge } from '@/components/badge'
import { Inline } from '@/components/layout'

const meta = {
  title: 'Components/Feedback/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Small labels for status indicators, categories, and counts. Available in solid, soft, and outline variants.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['solid', 'soft', 'outline', 'default', 'secondary'],
      description: 'The visual style of the badge',
    },
    children: {
      control: 'text',
      description: 'Badge content',
    },
  },
} satisfies Meta<typeof Badge>

export default meta
type Story = StoryObj<typeof meta>

export const Solid: Story = {
  args: {
    children: 'Solid',
    variant: 'solid',
  },
}

export const Soft: Story = {
  args: {
    children: 'Soft',
    variant: 'soft',
  },
}

export const Outline: Story = {
  args: {
    children: 'Outline',
    variant: 'outline',
  },
}

export const Secondary: Story = {
  args: {
    children: 'Secondary',
    variant: 'secondary',
  },
}

/**
 * All badge variants displayed together for comparison.
 */
export const AllVariants: Story = {
  args: {
    children: 'Badge',
  },
  render: () => (
    <Inline gap={3}>
      <Badge variant="solid">Solid</Badge>
      <Badge variant="soft">Soft</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="secondary">Secondary</Badge>
    </Inline>
  ),
}

/**
 * Badges used as status indicators in a typical workspace context.
 */
export const StatusIndicators: Story = {
  args: {
    children: 'Badge',
  },
  render: () => (
    <Inline gap={3}>
      <Badge variant="solid">Owner</Badge>
      <Badge variant="soft">Admin</Badge>
      <Badge variant="outline">Member</Badge>
    </Inline>
  ),
}

/**
 * Badges for invitation and action states.
 */
export const InvitationStates: Story = {
  args: {
    children: 'Badge',
  },
  render: () => (
    <Inline gap={3}>
      <Badge variant="soft">Pending</Badge>
      <Badge variant="solid">Accepted</Badge>
      <Badge variant="outline">Expired</Badge>
    </Inline>
  ),
}

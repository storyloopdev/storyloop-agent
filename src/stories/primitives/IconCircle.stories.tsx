import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { IconCircle } from '@/components/icon-circle'
import { Inline, Stack } from '@/components/layout'
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info as InfoIcon,
  Settings,
  User,
  Zap,
} from 'lucide-react'

const meta = {
  title: 'Components/Data Display/IconCircle',
  component: IconCircle,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Circular icon containers with semantic color variants. Used for status indicators, empty states, and feature icons.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'muted', 'success', 'error', 'warning', 'info'],
      description: 'Color variant',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl'],
      description: 'Size of the circle',
    },
  },
} satisfies Meta<typeof IconCircle>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    icon: Settings,
    variant: 'default',
  },
}

export const Success: Story = {
  args: {
    icon: CheckCircle,
    variant: 'success',
  },
}

export const Error: Story = {
  args: {
    icon: XCircle,
    variant: 'error',
  },
}

export const Warning: Story = {
  args: {
    icon: AlertTriangle,
    variant: 'warning',
  },
}

export const InfoVariant: Story = {
  args: {
    icon: InfoIcon,
    variant: 'info',
  },
}

/**
 * All size variants displayed together.
 */
export const Sizes: Story = {
  args: {
    icon: Zap,
  },
  render: () => (
    <Inline gap={4} align="center">
      <IconCircle icon={Zap} size="sm" variant="info" />
      <IconCircle icon={Zap} size="md" variant="info" />
      <IconCircle icon={Zap} size="lg" variant="info" />
      <IconCircle icon={Zap} size="xl" variant="info" />
    </Inline>
  ),
}

/**
 * All color variants displayed together.
 */
export const AllVariants: Story = {
  args: {
    icon: User,
  },
  render: () => (
    <Inline gap={4}>
      <IconCircle icon={User} variant="default" />
      <IconCircle icon={CheckCircle} variant="success" />
      <IconCircle icon={XCircle} variant="error" />
      <IconCircle icon={AlertTriangle} variant="warning" />
      <IconCircle icon={InfoIcon} variant="info" />
    </Inline>
  ),
}

/**
 * Status indicator pattern commonly used in dashboards.
 */
export const StatusIndicators: Story = {
  args: {
    icon: CheckCircle,
  },
  render: () => (
    <Stack gap={4}>
      <Inline gap={3} align="center">
        <IconCircle icon={CheckCircle} variant="success" size="sm" />
        <span className="text-sm">Sync completed successfully</span>
      </Inline>
      <Inline gap={3} align="center">
        <IconCircle icon={AlertTriangle} variant="warning" size="sm" />
        <span className="text-sm">Rate limit approaching</span>
      </Inline>
      <Inline gap={3} align="center">
        <IconCircle icon={XCircle} variant="error" size="sm" />
        <span className="text-sm">Connection failed</span>
      </Inline>
    </Stack>
  ),
}

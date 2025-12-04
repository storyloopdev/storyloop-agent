import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Button } from '@/components/button'
import { Inline } from '@/components/layout'
import { Mail, Loader2, ArrowRight } from 'lucide-react'

const meta = {
  title: 'Components/Form/Button',
  component: Button,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Primary action component with multiple variants and sizes. Supports icons, loading states, and disabled states.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'],
      description: 'The visual style of the button',
    },
    size: {
      control: 'select',
      options: ['default', 'sm', 'lg', 'icon', 'icon-sm', 'icon-lg'],
      description: 'The size of the button',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the button is disabled',
    },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: 'Button',
    variant: 'default',
    size: 'default',
  },
}

export const Destructive: Story = {
  args: {
    children: 'Delete',
    variant: 'destructive',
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

export const Ghost: Story = {
  args: {
    children: 'Ghost',
    variant: 'ghost',
  },
}

export const Link: Story = {
  args: {
    children: 'Link',
    variant: 'link',
  },
}

export const WithIcon: Story = {
  args: {
    children: (
      <>
        <Mail />
        Login with Email
      </>
    ),
  },
}

export const IconOnly: Story = {
  args: {
    size: 'icon',
    children: <Mail />,
    'aria-label': 'Send email',
  },
}

export const Loading: Story = {
  args: {
    disabled: true,
    children: (
      <>
        <Loader2 className="animate-spin" />
        Please wait
      </>
    ),
  },
}

export const AllVariants: Story = {
  render: () => (
    <Inline wrap gap={4}>
      <Button variant="default">Default</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="link">Link</Button>
    </Inline>
  ),
}

/**
 * Brand-colored buttons use our signature blue-purple accent.
 * The default variant automatically uses brand colors.
 * Notice the subtle shadow and smooth hover transition.
 */
export const BrandShowcase: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The default button variant uses our brand accent color (blue-purple). It features subtle shadows that intensify on hover for a polished, interactive feel.',
      },
    },
  },
  render: () => (
    <Inline gap={4}>
      <Button>Primary Action</Button>
      <Button variant="outline">Secondary</Button>
      <Button variant="ghost">Tertiary</Button>
    </Inline>
  ),
}

export const AllSizes: Story = {
  render: () => (
    <Inline gap={4} align="center">
      <Button size="sm">Small</Button>
      <Button size="default">Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon-sm">
        <ArrowRight />
      </Button>
      <Button size="icon">
        <ArrowRight />
      </Button>
      <Button size="icon-lg">
        <ArrowRight />
      </Button>
    </Inline>
  ),
}

export const Disabled: Story = {
  args: {
    children: 'Disabled',
    disabled: true,
  },
}

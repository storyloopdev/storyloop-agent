import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Text } from '@/components/typography'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Foundations/Typography/Text',
  component: Text,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Text component for body copy and descriptions. Supports multiple variants for different contexts.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['body', 'secondary', 'muted', 'help', 'error', 'success'],
      description: 'The visual style of the text',
    },
    align: {
      control: 'select',
      options: ['left', 'center', 'right'],
      description: 'Text alignment',
    },
    as: {
      control: 'select',
      options: ['p', 'span', 'div'],
      description: 'The HTML element to render',
    },
  },
} satisfies Meta<typeof Text>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: 'This is default body text used for main content.',
    variant: 'body',
  },
}

export const Body: Story = {
  args: {
    children: 'Body text for primary content. Clear and readable.',
    variant: 'body',
  },
}

export const Secondary: Story = {
  args: {
    children: 'Secondary text for supporting information.',
    variant: 'secondary',
  },
}

export const Muted: Story = {
  args: {
    children: 'Muted text for less prominent information.',
    variant: 'muted',
  },
}

export const Help: Story = {
  args: {
    children: 'Help text for form field descriptions and hints.',
    variant: 'help',
  },
}

export const Error: Story = {
  args: {
    children: 'Error text for validation messages.',
    variant: 'error',
  },
}

export const Success: Story = {
  args: {
    children: 'Success text for positive feedback.',
    variant: 'success',
  },
}

export const AllVariants: Story = {
  render: () => (
    <Stack gap={3}>
      <Text variant="body">Body: Primary content text</Text>
      <Text variant="secondary">Secondary: Supporting information</Text>
      <Text variant="muted">Muted: Less prominent text</Text>
      <Text variant="help">Help: Form hints and descriptions</Text>
      <Text variant="error">Error: Validation messages</Text>
      <Text variant="success">Success: Positive feedback</Text>
    </Stack>
  ),
}

export const Alignment: Story = {
  render: () => (
    <Stack gap={3}>
      <Text align="left">Left aligned text (default)</Text>
      <Text align="center">Center aligned text</Text>
      <Text align="right">Right aligned text</Text>
    </Stack>
  ),
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Divider } from '@/components/layout/divider'
import { Stack, Inline } from '@/components/layout'
import { Text } from '@/components/typography'

const meta = {
  title: 'Foundations/Layout/Divider',
  component: Divider,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Visual separator for dividing content sections. Supports horizontal and vertical orientations with configurable spacing.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'The direction of the divider',
    },
    spacing: {
      control: 'select',
      options: ['none', 'sm', 'md', 'lg'],
      description: 'Margin around the divider',
    },
    decorative: {
      control: 'boolean',
      description: 'If true, divider is hidden from screen readers',
    },
  },
} satisfies Meta<typeof Divider>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    orientation: 'horizontal',
    spacing: 'none',
  },
  decorators: [
    (Story) => (
      <div className="w-64">
        <Story />
      </div>
    ),
  ],
}

export const Horizontal: Story = {
  render: () => (
    <Stack gap={0} className="w-64">
      <Text>Content above</Text>
      <Divider spacing="md" />
      <Text>Content below</Text>
    </Stack>
  ),
}

export const Vertical: Story = {
  render: () => (
    <Inline gap={0} className="h-16 items-center">
      <Text>Left</Text>
      <Divider orientation="vertical" spacing="md" />
      <Text>Right</Text>
    </Inline>
  ),
}

export const SpacingVariants: Story = {
  render: () => (
    <Stack gap={8}>
      <Stack gap={0} className="w-64 rounded border p-4">
        <Text variant="muted">spacing=none</Text>
        <Divider spacing="none" />
        <Text>No margin around divider</Text>
      </Stack>
      <Stack gap={0} className="w-64 rounded border p-4">
        <Text variant="muted">spacing=sm</Text>
        <Divider spacing="sm" />
        <Text>Small margin (my-2)</Text>
      </Stack>
      <Stack gap={0} className="w-64 rounded border p-4">
        <Text variant="muted">spacing=md</Text>
        <Divider spacing="md" />
        <Text>Medium margin (my-4)</Text>
      </Stack>
      <Stack gap={0} className="w-64 rounded border p-4">
        <Text variant="muted">spacing=lg</Text>
        <Divider spacing="lg" />
        <Text>Large margin (my-6)</Text>
      </Stack>
    </Stack>
  ),
}

export const VerticalSpacingVariants: Story = {
  render: () => (
    <Inline gap={8}>
      <Inline gap={0} className="h-16 items-center rounded border p-4">
        <Text variant="muted">sm</Text>
        <Divider orientation="vertical" spacing="sm" />
        <Text>mx-2</Text>
      </Inline>
      <Inline gap={0} className="h-16 items-center rounded border p-4">
        <Text variant="muted">md</Text>
        <Divider orientation="vertical" spacing="md" />
        <Text>mx-4</Text>
      </Inline>
      <Inline gap={0} className="h-16 items-center rounded border p-4">
        <Text variant="muted">lg</Text>
        <Divider orientation="vertical" spacing="lg" />
        <Text>mx-6</Text>
      </Inline>
    </Inline>
  ),
}

/**
 * Non-decorative dividers are announced to screen readers as separators.
 * Use for meaningful content divisions.
 */
export const Semantic: Story = {
  render: () => (
    <Stack gap={0} className="w-64">
      <Text>Section 1</Text>
      <Divider spacing="md" decorative={false} />
      <Text>Section 2</Text>
    </Stack>
  ),
}

/**
 * Common usage pattern: dividing form sections or settings groups.
 */
export const InSettingsContext: Story = {
  render: () => (
    <Stack gap={0} className="w-96 rounded border p-4">
      <Stack gap={2}>
        <Text variant="secondary">Connection Settings</Text>
        <Text variant="muted">Configure your API connection</Text>
      </Stack>
      <Divider spacing="md" />
      <Stack gap={2}>
        <Text variant="secondary">Authentication</Text>
        <Text variant="muted">Manage tokens and credentials</Text>
      </Stack>
      <Divider spacing="md" />
      <Stack gap={2}>
        <Text variant="secondary">Advanced</Text>
        <Text variant="muted">Additional configuration options</Text>
      </Stack>
    </Stack>
  ),
}

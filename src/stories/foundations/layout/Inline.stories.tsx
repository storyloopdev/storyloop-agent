import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Inline, Stack } from '@/components/layout'
import { Text } from '@/components/typography'

const meta = {
  title: 'Foundations/Layout/Inline',
  component: Inline,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Horizontal flex container for inline elements with consistent spacing. Use for buttons, tags, and horizontal layouts.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    gap: {
      control: 'select',
      options: [0, 1, 2, 3, 4, 6, 8],
      description: 'Space between child elements',
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end', 'baseline', 'stretch'],
      description: 'Vertical alignment of children',
    },
    justify: {
      control: 'select',
      options: ['start', 'center', 'end', 'between'],
      description: 'Horizontal distribution of children',
    },
    wrap: {
      control: 'boolean',
      description: 'Whether items should wrap to next line',
    },
  },
} satisfies Meta<typeof Inline>

export default meta
type Story = StoryObj<typeof meta>

const Box = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded bg-neutral-200 px-3 py-2 text-sm">{children}</div>
)

export const Default: Story = {
  args: {
    gap: 2,
    children: (
      <>
        <Box>Item 1</Box>
        <Box>Item 2</Box>
        <Box>Item 3</Box>
      </>
    ),
  },
}

export const GapVariants: Story = {
  render: () => (
    <Stack gap={6}>
      <Stack gap={2}>
        <Text variant="muted">gap=1</Text>
        <Inline gap={1}>
          <Box>Item</Box>
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">gap=4</Text>
        <Inline gap={4}>
          <Box>Item</Box>
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">gap=8</Text>
        <Inline gap={8}>
          <Box>Item</Box>
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
    </Stack>
  ),
}

export const JustifyVariants: Story = {
  render: () => (
    <Stack gap={6}>
      <Stack gap={2}>
        <Text variant="muted">justify=start</Text>
        <Inline justify="start" className="border border-dashed border-neutral-300 p-4">
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">justify=center</Text>
        <Inline justify="center" className="border border-dashed border-neutral-300 p-4">
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">justify=end</Text>
        <Inline justify="end" className="border border-dashed border-neutral-300 p-4">
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">justify=between</Text>
        <Inline justify="between" className="border border-dashed border-neutral-300 p-4">
          <Box>Item</Box>
          <Box>Item</Box>
        </Inline>
      </Stack>
    </Stack>
  ),
}

export const Wrapping: Story = {
  render: () => (
    <Stack gap={2} className="max-w-md">
      <Text variant="muted">wrap=true</Text>
      <Inline wrap gap={2} className="border border-dashed border-neutral-300 p-4">
        <Box>Tag 1</Box>
        <Box>Tag 2</Box>
        <Box>Tag 3</Box>
        <Box>Tag 4</Box>
        <Box>Tag 5</Box>
        <Box>Tag 6</Box>
        <Box>Tag 7</Box>
        <Box>Tag 8</Box>
      </Inline>
    </Stack>
  ),
}

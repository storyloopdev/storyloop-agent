import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Stack, Inline } from '@/components/layout'
import { Text } from '@/components/typography'

const meta = {
  title: 'Foundations/Layout/Stack',
  component: Stack,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Vertical flex container for stacking elements with consistent spacing. Use for vertical layouts like forms, card content, and page sections.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    gap: {
      control: 'select',
      options: [0, 1, 2, 3, 4, 6, 8, 10, 12],
      description: 'Space between child elements',
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end', 'stretch'],
      description: 'Horizontal alignment of children',
    },
  },
} satisfies Meta<typeof Stack>

export default meta
type Story = StoryObj<typeof meta>

/** Placeholder box for demo purposes */
const DemoBox = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded bg-neutral-200 p-4 text-sm">{children}</div>
)

export const Default: Story = {
  args: {
    gap: 4,
    children: (
      <>
        <DemoBox>Item 1</DemoBox>
        <DemoBox>Item 2</DemoBox>
        <DemoBox>Item 3</DemoBox>
      </>
    ),
  },
}

export const GapVariants: Story = {
  render: () => (
    <Inline gap={8} align="start">
      <Stack gap={2}>
        <Text variant="muted">gap=2</Text>
        <Stack gap={2}>
          <DemoBox>Item</DemoBox>
          <DemoBox>Item</DemoBox>
          <DemoBox>Item</DemoBox>
        </Stack>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">gap=4</Text>
        <Stack gap={4}>
          <DemoBox>Item</DemoBox>
          <DemoBox>Item</DemoBox>
          <DemoBox>Item</DemoBox>
        </Stack>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">gap=8</Text>
        <Stack gap={8}>
          <DemoBox>Item</DemoBox>
          <DemoBox>Item</DemoBox>
          <DemoBox>Item</DemoBox>
        </Stack>
      </Stack>
    </Inline>
  ),
}

export const AlignVariants: Story = {
  render: () => (
    <Inline gap={8} align="start">
      <Stack gap={2} className="w-48">
        <Text variant="muted">align=start</Text>
        <Stack align="start" className="border border-dashed border-neutral-300 p-4">
          <DemoBox>Short</DemoBox>
          <DemoBox>Medium length</DemoBox>
          <DemoBox>Item</DemoBox>
        </Stack>
      </Stack>
      <Stack gap={2} className="w-48">
        <Text variant="muted">align=center</Text>
        <Stack align="center" className="border border-dashed border-neutral-300 p-4">
          <DemoBox>Short</DemoBox>
          <DemoBox>Medium length</DemoBox>
          <DemoBox>Item</DemoBox>
        </Stack>
      </Stack>
      <Stack gap={2} className="w-48">
        <Text variant="muted">align=stretch</Text>
        <Stack align="stretch" className="border border-dashed border-neutral-300 p-4">
          <DemoBox>Short</DemoBox>
          <DemoBox>Medium length</DemoBox>
          <DemoBox>Item</DemoBox>
        </Stack>
      </Stack>
    </Inline>
  ),
}

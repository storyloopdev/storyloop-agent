import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Grid, Stack } from '@/components/layout'
import { Text } from '@/components/typography'

const meta = {
  title: 'Foundations/Layout/Grid',
  component: Grid,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Responsive grid container with preset column configurations. Automatically adjusts columns based on viewport size.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    cols: {
      control: 'select',
      options: [1, 2, 3, 4],
      description: 'Number of columns (responsive)',
    },
    gap: {
      control: 'select',
      options: [0, 1, 2, 3, 4, 6, 8],
      description: 'Space between grid items',
    },
    align: {
      control: 'select',
      options: ['start', 'center', 'end', 'stretch'],
      description: 'Vertical alignment of items',
    },
  },
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

const Box = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded bg-neutral-200 p-4 text-center text-sm">{children}</div>
)

export const Default: Story = {
  args: {
    cols: 2,
    gap: 4,
    children: (
      <>
        <Box>Item 1</Box>
        <Box>Item 2</Box>
        <Box>Item 3</Box>
        <Box>Item 4</Box>
      </>
    ),
  },
}

export const OneColumn: Story = {
  args: {
    cols: 1,
    gap: 4,
    children: (
      <>
        <Box>Item 1</Box>
        <Box>Item 2</Box>
        <Box>Item 3</Box>
      </>
    ),
  },
}

export const TwoColumns: Story = {
  args: {
    cols: 2,
    gap: 4,
    children: (
      <>
        <Box>Item 1</Box>
        <Box>Item 2</Box>
        <Box>Item 3</Box>
        <Box>Item 4</Box>
      </>
    ),
  },
}

export const ThreeColumns: Story = {
  args: {
    cols: 3,
    gap: 4,
    children: (
      <>
        <Box>Item 1</Box>
        <Box>Item 2</Box>
        <Box>Item 3</Box>
        <Box>Item 4</Box>
        <Box>Item 5</Box>
        <Box>Item 6</Box>
      </>
    ),
  },
}

export const FourColumns: Story = {
  args: {
    cols: 4,
    gap: 4,
    children: (
      <>
        <Box>Item 1</Box>
        <Box>Item 2</Box>
        <Box>Item 3</Box>
        <Box>Item 4</Box>
        <Box>Item 5</Box>
        <Box>Item 6</Box>
        <Box>Item 7</Box>
        <Box>Item 8</Box>
      </>
    ),
  },
}

export const GapVariants: Story = {
  render: () => (
    <Stack gap={8}>
      <Stack gap={2}>
        <Text variant="muted">gap=2</Text>
        <Grid cols={3} gap={2}>
          <Box>1</Box>
          <Box>2</Box>
          <Box>3</Box>
        </Grid>
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">gap=6</Text>
        <Grid cols={3} gap={6}>
          <Box>1</Box>
          <Box>2</Box>
          <Box>3</Box>
        </Grid>
      </Stack>
    </Stack>
  ),
}

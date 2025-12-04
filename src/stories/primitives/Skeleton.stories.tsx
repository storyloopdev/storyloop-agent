import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Skeleton } from '@/components/skeleton'
import { Stack, Inline } from '@/components/layout'
import { Card, CardHeader, CardContent } from '@/components/card'

const meta = {
  title: 'Components/Feedback/Skeleton',
  component: Skeleton,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Loading placeholder with pulse animation. Use to indicate content is loading while maintaining layout stability.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    className: 'h-4 w-48',
  },
}

export const Circle: Story = {
  args: {
    className: 'h-12 w-12 rounded-full',
  },
}

export const Square: Story = {
  args: {
    className: 'h-24 w-24',
  },
}

/**
 * Text line skeleton for loading paragraphs.
 */
export const TextLines: Story = {
  args: {
    className: 'h-4',
  },
  render: () => (
    <Stack gap={2} className="w-64">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </Stack>
  ),
}

/**
 * Card skeleton for loading card content.
 */
export const CardSkeleton: Story = {
  args: {
    className: 'h-4',
  },
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent>
        <Stack gap={2}>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </Stack>
      </CardContent>
    </Card>
  ),
}

/**
 * User profile skeleton pattern.
 */
export const ProfileSkeleton: Story = {
  args: {
    className: 'h-4',
  },
  render: () => (
    <Inline gap={3} align="center">
      <Skeleton className="h-10 w-10 rounded-full" />
      <Stack gap={2}>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-3 w-32" />
      </Stack>
    </Inline>
  ),
}

/**
 * Table row skeleton for loading table data.
 */
export const TableRowSkeleton: Story = {
  args: {
    className: 'h-4',
  },
  render: () => (
    <Stack gap={3} className="w-full max-w-md">
      {[1, 2, 3].map((i) => (
        <Inline key={i} gap={4} align="center" className="p-3 border rounded-md">
          <Skeleton className="h-8 w-8 rounded" />
          <Stack gap={1} className="flex-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </Stack>
          <Skeleton className="h-6 w-16 rounded-full" />
        </Inline>
      ))}
    </Stack>
  ),
}

/**
 * Form skeleton for loading forms.
 */
export const FormSkeleton: Story = {
  args: {
    className: 'h-4',
  },
  render: () => (
    <Stack gap={4} className="w-80">
      <Stack gap={2}>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full rounded-md" />
      </Stack>
      <Stack gap={2}>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-10 w-full rounded-md" />
      </Stack>
      <Stack gap={2}>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-24 w-full rounded-md" />
      </Stack>
      <Skeleton className="h-10 w-24 rounded-md" />
    </Stack>
  ),
}

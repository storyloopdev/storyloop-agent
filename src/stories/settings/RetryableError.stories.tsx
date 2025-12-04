import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { RetryableError } from '@/app/(app)/settings/_components/retryable-error'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Settings/RetryableError',
  component: RetryableError,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Error message with inline retry action. Use for auto-save failures where user can retry without data loss.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    message: {
      control: 'text',
      description: 'Error message to display',
    },
    isRetrying: {
      control: 'boolean',
      description: 'Whether a retry is in progress',
    },
    onRetry: {
      description: 'Callback when retry button is clicked',
    },
  },
  args: {
    message: 'Failed to save changes. Please try again.',
    isRetrying: false,
    onRetry: () => console.log('Retry clicked'),
  },
} satisfies Meta<typeof RetryableError>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default error state with retry button.
 */
export const Default: Story = {}

/**
 * Retrying state - button disabled and shows "Retrying..." text.
 */
export const Retrying: Story = {
  args: {
    isRetrying: true,
  },
}

/**
 * Different error messages for various contexts.
 */
export const ErrorMessages: Story = {
  render: (args) => (
    <Stack gap={4} className="max-w-md">
      <RetryableError
        message="Failed to save review fields."
        onRetry={args.onRetry}
      />
      <RetryableError
        message="An unexpected error occurred. Please try again."
        onRetry={args.onRetry}
      />
      <RetryableError
        message="Network error. Check your connection."
        onRetry={args.onRetry}
      />
    </Stack>
  ),
}

/**
 * With custom width constraint.
 */
export const Constrained: Story = {
  args: {
    message: 'Failed to save review fields.',
    className: 'max-w-md',
  },
}

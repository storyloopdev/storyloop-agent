import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Notification } from '@/components/notification'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Components/Feedback/Notification',
  component: Notification,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Inline notification banners for form errors, status messages, and feedback. Supports error, success, warning, and info variants.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['error', 'success', 'warning', 'info'],
      description: 'Notification type',
    },
    message: {
      control: 'text',
      description: 'Notification message',
    },
    mode: {
      control: 'select',
      options: ['inline', 'toast'],
      description: 'Display mode (inline renders, toast triggers sonner)',
    },
  },
} satisfies Meta<typeof Notification>

export default meta
type Story = StoryObj<typeof meta>

export const Error: Story = {
  args: {
    type: 'error',
    message: 'Failed to save changes. Please try again.',
    mode: 'inline',
  },
}

export const Success: Story = {
  args: {
    type: 'success',
    message: 'Settings saved successfully.',
    mode: 'inline',
  },
}

export const Warning: Story = {
  args: {
    type: 'warning',
    message: 'Your API key will expire in 7 days.',
    mode: 'inline',
  },
}

export const Info: Story = {
  args: {
    type: 'info',
    message: 'Sync will begin automatically in 5 minutes.',
    mode: 'inline',
  },
}

/**
 * All notification types displayed together.
 */
export const AllTypes: Story = {
  args: {
    type: 'info',
    message: 'Notification',
    mode: 'inline',
  },
  render: () => (
    <Stack gap={3} className="w-96">
      <Notification
        type="error"
        message="Unable to connect to Azure DevOps."
        mode="inline"
      />
      <Notification
        type="success"
        message="Work items synced successfully."
        mode="inline"
      />
      <Notification
        type="warning"
        message="Rate limit approaching (90% used)."
        mode="inline"
      />
      <Notification
        type="info"
        message="Background sync is running."
        mode="inline"
      />
    </Stack>
  ),
}

/**
 * Form validation error pattern.
 */
export const FormValidation: Story = {
  args: {
    type: 'error',
    message: 'Validation error',
    mode: 'inline',
  },
  render: () => (
    <Stack gap={4} className="w-80">
      <div className="space-y-2">
        <label className="text-sm font-medium">Organization URL</label>
        <input
          type="text"
          className="w-full rounded-md border px-3 py-2 text-sm"
          placeholder="https://dev.azure.com/org"
          defaultValue="invalid-url"
        />
        <Notification
          type="error"
          message="Please enter a valid Azure DevOps URL."
          mode="inline"
        />
      </div>
    </Stack>
  ),
}

/**
 * Long message handling.
 */
export const LongMessage: Story = {
  args: {
    type: 'warning',
    message:
      'Your subscription will expire on December 31, 2024. Please update your payment method to continue using premium features without interruption.',
    mode: 'inline',
  },
}

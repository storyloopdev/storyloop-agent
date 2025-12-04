import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { FormError } from '@/app/(onboarding)/onboarding/_components/form-error'
import { Stack } from '@/components/layout'
import { Input } from '@/components/input'
import { Button } from '@/components/button'

const meta = {
  title: 'Onboarding/FormError',
  component: FormError,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Error display component for forms. Shows error messages with an alert icon in a red-tinted container. Returns null when no error is present to avoid layout shifts.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    error: {
      control: 'text',
      description: 'The error message to display. If null/undefined, nothing renders.',
    },
    id: {
      control: 'text',
      description: 'Optional ID for aria-describedby associations',
    },
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FormError>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    error: 'Please enter a valid email address.',
  },
}

export const LongError: Story = {
  args: {
    error: 'The connection to Azure DevOps failed. Please check your organization URL and Personal Access Token, then try again.',
  },
}

export const NoError: Story = {
  args: {
    error: null,
  },
  parameters: {
    docs: {
      description: {
        story: 'When error is null or undefined, the component returns null and renders nothing.',
      },
    },
  },
}

export const WithId: Story = {
  args: {
    id: 'email-error',
    error: 'Invalid email format.',
  },
}

/**
 * FormError is typically used below form fields or at the top of forms
 * to display validation or submission errors.
 */
export const InFormContext: Story = {
  render: () => (
    <Stack gap={4}>
      <Stack gap={2}>
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="email"
          type="email"
          placeholder="email@example.com"
          defaultValue="invalid-email"
          aria-describedby="email-error"
          aria-invalid="true"
          className="border-red-300"
        />
        <FormError id="email-error" error="Please enter a valid email address." />
      </Stack>
      <Button>Submit</Button>
    </Stack>
  ),
}

/**
 * Multiple errors can be shown in a form by using multiple FormError components.
 */
export const MultipleErrors: Story = {
  render: () => (
    <Stack gap={4}>
      <FormError error="Organization URL is required." />
      <FormError error="Personal Access Token must be at least 52 characters." />
      <FormError error="Project name cannot contain special characters." />
    </Stack>
  ),
}

/**
 * Common error message examples from the application.
 */
export const CommonErrors: Story = {
  render: () => (
    <Stack gap={3}>
      <FormError error="Connection failed. Please check your credentials." />
      <FormError error="You don't have permission to perform this action." />
      <FormError error="The session has expired. Please sign in again." />
      <FormError error="Rate limit exceeded. Please try again later." />
    </Stack>
  ),
}

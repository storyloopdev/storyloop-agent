import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { InfoBox } from '@/components/info-box'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Components/Utility/InfoBox',
  component: InfoBox,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Alert-style container for displaying messages, warnings, errors, and success states. Supports optional icons and titles.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['info', 'success', 'warning', 'error', 'muted'],
      description: 'The visual style and color scheme',
    },
    showIcon: {
      control: 'boolean',
      description: 'Show the default icon for this variant',
    },
    title: {
      control: 'text',
      description: 'Optional title above the content',
    },
  },
} satisfies Meta<typeof InfoBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    variant: 'info',
    children: 'This is an informational message.',
  },
}

export const Info: Story = {
  args: {
    variant: 'info',
    showIcon: true,
    children: 'Configure your Azure DevOps connection to get started.',
  },
}

export const Success: Story = {
  args: {
    variant: 'success',
    showIcon: true,
    children: 'Connection successful! Your configuration has been saved.',
  },
}

export const Warning: Story = {
  args: {
    variant: 'warning',
    showIcon: true,
    children: 'Your PAT token will expire in 7 days.',
  },
}

export const Error: Story = {
  args: {
    variant: 'error',
    showIcon: true,
    children: 'Connection failed. Please check your credentials.',
  },
}

export const Muted: Story = {
  args: {
    variant: 'muted',
    children: 'This is a neutral, muted message.',
  },
}

export const WithTitle: Story = {
  args: {
    variant: 'info',
    showIcon: true,
    title: 'Getting Started',
    children: 'Follow these steps to configure your workspace.',
  },
}

export const AllVariants: Story = {
  render: () => (
    <Stack gap={4}>
      <InfoBox variant="info" showIcon>
        Info: Informational message for the user.
      </InfoBox>
      <InfoBox variant="success" showIcon>
        Success: Operation completed successfully.
      </InfoBox>
      <InfoBox variant="warning" showIcon>
        Warning: Something needs your attention.
      </InfoBox>
      <InfoBox variant="error" showIcon>
        Error: Something went wrong.
      </InfoBox>
      <InfoBox variant="muted">Muted: Neutral informational content.</InfoBox>
    </Stack>
  ),
}

export const WithLongContent: Story = {
  args: {
    variant: 'info',
    showIcon: true,
    title: 'Azure DevOps Configuration',
    children:
      'To connect to Azure DevOps, you need to provide your organization name, project name, and a Personal Access Token (PAT) with Work Items (Read) scope. The PAT will be encrypted and stored securely.',
  },
}

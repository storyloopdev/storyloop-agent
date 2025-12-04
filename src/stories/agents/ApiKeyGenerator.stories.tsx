import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ApiKeyGenerator } from '@/app/(app)/settings/agents/_components/api-key-generator'

const meta = {
  title: 'Agents/ApiKeyGenerator',
  component: ApiKeyGenerator,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Form for generating API keys for agent authentication. Supports inline and dialog variants for different use cases.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['inline', 'dialog'],
      description: 'UI presentation variant',
    },
    hideNameField: {
      control: 'boolean',
      description: 'Hide the name field and use default name',
    },
    hideExpirationField: {
      control: 'boolean',
      description: 'Hide the expiration field',
    },
    buttonLabel: {
      control: 'text',
      description: 'Custom button label',
    },
    description: {
      control: 'text',
      description: 'Custom description text',
    },
    defaultName: {
      control: 'text',
      description: 'Default name for the key',
    },
  },
  args: {
    onKeyGenerated: () => {},
    workspaceId: 'workspace-123',
  },
} satisfies Meta<typeof ApiKeyGenerator>

export default meta
type Story = StoryObj<typeof meta>

export const InlineDefault: Story = {
  args: {
    variant: 'inline',
  },
}

export const InlineWithDescription: Story = {
  args: {
    variant: 'inline',
    description: 'Generate an API key to authenticate your background worker with this workspace.',
  },
}

export const InlineSimplified: Story = {
  args: {
    variant: 'inline',
    hideNameField: true,
    hideExpirationField: true,
    defaultName: 'Agent key',
    buttonLabel: 'Generate Key',
  },
}

export const DialogVariant: Story = {
  args: {
    variant: 'dialog',
    buttonLabel: 'Generate API Key',
  },
}

export const CustomButtonLabel: Story = {
  args: {
    variant: 'inline',
    buttonLabel: 'Create New Key',
  },
}

export const HiddenFields: Story = {
  args: {
    variant: 'inline',
    hideNameField: true,
    hideExpirationField: true,
    defaultName: 'Production Agent',
    description: 'A new API key will be generated with default settings.',
  },
}

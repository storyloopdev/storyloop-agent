import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { RevealableInput } from '@/components/revealable-input'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Components/Form/RevealableInput',
  component: RevealableInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Password/token input with show/hide toggle and optional configuration status indicator. Used for sensitive fields like API keys and PAT tokens.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isConfigured: {
      control: 'boolean',
      description: 'Shows configuration status indicator (Configured/Not configured)',
    },
    revealed: {
      control: 'boolean',
      description: 'Initial reveal state of the input',
    },
    required: {
      control: 'boolean',
      description: 'Shows required indicator (*) on label',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the input is disabled',
    },
    size: {
      control: 'select',
      options: ['sm', 'default', 'lg'],
      description: 'The size of the input',
    },
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RevealableInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    id: 'api-key',
    label: 'API Key',
    placeholder: 'Enter your API key',
  },
}

export const Configured: Story = {
  args: {
    id: 'pat-token',
    label: 'Personal Access Token',
    placeholder: '••••••••••••••••',
    defaultValue: 'ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    isConfigured: true,
  },
}

export const NotConfigured: Story = {
  args: {
    id: 'pat-token',
    label: 'Personal Access Token',
    placeholder: 'Enter your PAT token',
    isConfigured: false,
  },
}

export const Required: Story = {
  args: {
    id: 'secret-key',
    label: 'Secret Key',
    placeholder: 'Required field',
    required: true,
  },
}

export const WithHelpText: Story = {
  args: {
    id: 'encryption-key',
    label: 'Encryption Key',
    placeholder: 'Enter 32-character key',
    helpText: 'Must be exactly 32 characters. Used for AES-256 encryption.',
  },
}

export const Revealed: Story = {
  args: {
    id: 'visible-token',
    label: 'Token (Visible)',
    defaultValue: 'sk-1234567890abcdef',
    revealed: true,
  },
}

export const Disabled: Story = {
  args: {
    id: 'disabled-key',
    label: 'API Key',
    defaultValue: 'api_xxxxxxxxxxxxx',
    disabled: true,
    isConfigured: true,
  },
}

export const Small: Story = {
  args: {
    id: 'small-input',
    label: 'API Key',
    placeholder: 'Small input',
    size: 'sm',
  },
}

export const Large: Story = {
  args: {
    id: 'large-input',
    label: 'API Key',
    placeholder: 'Large input',
    size: 'lg',
  },
}

/**
 * Shows all configuration states side by side for comparison.
 */
export const AllStates: Story = {
  args: {
    id: 'all-states',
  },
  render: () => (
    <Stack gap={6} className="w-80">
      <RevealableInput
        id="configured"
        label="Configured Token"
        defaultValue="ghp_configured_token_value"
        isConfigured={true}
      />
      <RevealableInput
        id="not-configured"
        label="Not Configured Token"
        placeholder="Enter token..."
        isConfigured={false}
      />
      <RevealableInput
        id="no-status"
        label="Without Status Indicator"
        placeholder="No configuration status shown"
      />
      <RevealableInput
        id="required-with-help"
        label="Required with Help"
        placeholder="Enter value..."
        required
        helpText="This field is required for the connection to work."
        isConfigured={false}
      />
    </Stack>
  ),
}

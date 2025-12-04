import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CodeBlock } from '@/app/(app)/settings/agents/_components/code-block'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Settings/Agents/CodeBlock',
  component: CodeBlock,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Display code snippets with syntax highlighting, optional title, and copy functionality. Used for CLI commands, configuration, and code examples.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['dark', 'light'],
      description: 'Visual style of the code block',
    },
    size: {
      control: 'select',
      options: ['default', 'compact'],
      description: 'Size variant',
    },
    copyable: {
      control: 'boolean',
      description: 'Show copy button',
    },
    title: {
      control: 'text',
      description: 'Optional header title',
    },
    maxHeight: {
      control: 'text',
      description: 'Maximum height for scrollable content',
    },
  },
} satisfies Meta<typeof CodeBlock>

export default meta
type Story = StoryObj<typeof meta>

const sampleCommand = 'npm install @storyloop/agent --global'

const sampleConfig = `{
  "apiUrl": "https://api.storyloop.com",
  "workspaceId": "ws_abc123",
  "apiKey": "YOUR_API_KEY"
}`

const multiLineCommand = `# Download and install the agent
curl -fsSL https://get.storyloop.com/install.sh | bash

# Configure with your API key
storyloop configure --api-key YOUR_KEY

# Start the agent
storyloop start`

export const Default: Story = {
  args: {
    code: sampleCommand,
    title: 'Terminal',
  },
}

export const DarkVariant: Story = {
  args: {
    code: sampleCommand,
    title: 'Install Command',
    variant: 'dark',
  },
}

export const LightVariant: Story = {
  args: {
    code: sampleCommand,
    title: 'Install Command',
    variant: 'light',
  },
}

export const Compact: Story = {
  args: {
    code: sampleCommand,
    title: 'Command',
    size: 'compact',
  },
}

export const WithoutTitle: Story = {
  args: {
    code: sampleCommand,
    copyable: true,
  },
}

export const WithoutCopy: Story = {
  args: {
    code: sampleCommand,
    title: 'Read Only',
    copyable: false,
  },
}

export const MultiLine: Story = {
  args: {
    code: multiLineCommand,
    title: 'Installation Steps',
  },
}

export const JsonConfig: Story = {
  args: {
    code: sampleConfig,
    title: 'config.json',
    variant: 'light',
  },
}

export const WithMaxHeight: Story = {
  args: {
    code: `${multiLineCommand}\n\n# Additional commands\nstoryloop status\nstoryloop logs --tail 100\nstoryloop stop`,
    title: 'Scrollable Content',
    maxHeight: '150px',
  },
}

/**
 * All variants displayed together for comparison.
 */
export const AllVariants: Story = {
  args: {
    code: sampleCommand,
  },
  render: () => (
    <Stack gap={4} className="w-[500px]">
      <CodeBlock code={sampleCommand} title="Dark (Default)" variant="dark" />
      <CodeBlock code={sampleCommand} title="Light" variant="light" />
      <CodeBlock code={sampleCommand} title="Compact" size="compact" />
    </Stack>
  ),
}

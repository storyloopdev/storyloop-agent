import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CodeText } from '@/components/typography/code-text'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'

const meta = {
  title: 'Foundations/Typography/CodeText',
  component: CodeText,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Inline code text component for displaying code snippets, variable names, file paths, and technical values. Uses monospace font with subtle background.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'muted', 'error', 'success'],
      description: 'The visual style of the code text',
    },
  },
} satisfies Meta<typeof CodeText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: 'npm install',
    variant: 'default',
  },
}

export const Muted: Story = {
  args: {
    children: '/api/v1/users',
    variant: 'muted',
  },
}

export const Error: Story = {
  args: {
    children: 'TypeError: undefined is not a function',
    variant: 'error',
  },
}

export const Success: Story = {
  args: {
    children: 'Build completed successfully',
    variant: 'success',
  },
}

export const AllVariants: Story = {
  render: () => (
    <Stack gap={3}>
      <CodeText variant="default">default: npm run build</CodeText>
      <CodeText variant="muted">muted: /src/components/</CodeText>
      <CodeText variant="error">error: ENOENT: no such file</CodeText>
      <CodeText variant="success">success: Tests passed</CodeText>
    </Stack>
  ),
}

/**
 * CodeText is designed for inline use within body text.
 */
export const InlineUsage: Story = {
  render: () => (
    <Stack gap={4}>
      <Text>
        Run <CodeText>npm install</CodeText> to install dependencies.
      </Text>
      <Text>
        The config file is located at <CodeText variant="muted">/etc/app/config.json</CodeText>.
      </Text>
      <Text>
        Error: <CodeText variant="error">MODULE_NOT_FOUND</CodeText> - check your imports.
      </Text>
      <Text>
        Status: <CodeText variant="success">CONNECTED</CodeText> - ready to sync.
      </Text>
    </Stack>
  ),
}

/**
 * Common use cases for CodeText in settings and configuration UI.
 */
export const ConfigurationExamples: Story = {
  render: () => (
    <Stack gap={4}>
      <Text variant="secondary">
        API endpoint: <CodeText>https://api.example.com/v2</CodeText>
      </Text>
      <Text variant="secondary">
        Environment: <CodeText variant="muted">production</CodeText>
      </Text>
      <Text variant="secondary">
        Last error: <CodeText variant="error">Connection timeout</CodeText>
      </Text>
      <Text variant="secondary">
        Build status: <CodeText variant="success">passing</CodeText>
      </Text>
    </Stack>
  ),
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ServiceHealthIndicator } from '@/components/service-health-indicator'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Components/ServiceHealthIndicator',
  component: ServiceHealthIndicator,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Displays the health state of an external service (Azure DevOps, Azure OpenAI). Uses circuit breaker states: healthy (closed), degraded (half-open), unavailable (open).',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    state: {
      control: 'select',
      options: ['healthy', 'degraded', 'unavailable', 'unknown'],
      description: 'The health state of the service',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Size variant',
    },
    serviceName: {
      control: 'text',
      description: 'Name of the service being monitored',
    },
    reason: {
      control: 'text',
      description: 'Reason for the current state',
    },
    showLabel: {
      control: 'boolean',
      description: 'Show the state label text',
    },
    showReason: {
      control: 'boolean',
      description: 'Show the reason text (if provided)',
    },
    loading: {
      control: 'boolean',
      description: 'Show loading spinner',
    },
  },
} satisfies Meta<typeof ServiceHealthIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    state: 'healthy',
    serviceName: 'Azure DevOps',
  },
}

export const Healthy: Story = {
  args: {
    state: 'healthy',
    serviceName: 'Azure DevOps',
    showLabel: true,
  },
}

export const Degraded: Story = {
  args: {
    state: 'degraded',
    serviceName: 'Azure OpenAI',
    showLabel: true,
    showReason: true,
    reason: 'Testing recovery after failures',
  },
}

export const Unavailable: Story = {
  args: {
    state: 'unavailable',
    serviceName: 'Azure DevOps',
    showLabel: true,
    showReason: true,
    reason: 'Circuit breaker open - 5 consecutive failures',
  },
}

export const UnavailableWithAuthError: Story = {
  args: {
    state: 'unavailable',
    serviceName: 'Azure DevOps',
    showLabel: true,
    showReason: true,
    reason: 'Credentials expired or invalid (401)',
  },
}

export const Unknown: Story = {
  args: {
    state: 'unknown',
    serviceName: 'Azure OpenAI',
    showLabel: true,
  },
}

export const Loading: Story = {
  args: {
    serviceName: 'Azure DevOps',
    loading: true,
    showLabel: true,
  },
}

export const SmallSize: Story = {
  args: {
    state: 'healthy',
    serviceName: 'ADO',
    size: 'sm',
    showLabel: true,
  },
}

export const LargeSize: Story = {
  args: {
    state: 'healthy',
    serviceName: 'Azure DevOps',
    size: 'lg',
    showLabel: true,
  },
}

export const LabelOnly: Story = {
  args: {
    state: 'healthy',
    showLabel: true,
  },
}

export const AllStates: Story = {
  render: () => (
    <Stack gap={4}>
      <ServiceHealthIndicator
        state="healthy"
        serviceName="Azure DevOps"
        showLabel
      />
      <ServiceHealthIndicator
        state="degraded"
        serviceName="Azure OpenAI"
        showLabel
        showReason
        reason="Testing recovery after failures"
      />
      <ServiceHealthIndicator
        state="unavailable"
        serviceName="Azure DevOps"
        showLabel
        showReason
        reason="Circuit breaker open - credentials expired (401)"
      />
      <ServiceHealthIndicator
        state="unknown"
        serviceName="Service"
        showLabel
      />
      <ServiceHealthIndicator
        serviceName="Azure DevOps"
        loading
        showLabel
      />
    </Stack>
  ),
}

export const AllSizes: Story = {
  render: () => (
    <Stack gap={4}>
      <ServiceHealthIndicator
        state="healthy"
        serviceName="Small"
        size="sm"
        showLabel
      />
      <ServiceHealthIndicator
        state="healthy"
        serviceName="Medium"
        size="md"
        showLabel
      />
      <ServiceHealthIndicator
        state="healthy"
        serviceName="Large"
        size="lg"
        showLabel
      />
    </Stack>
  ),
}

export const ServiceDashboard: Story = {
  name: 'Dashboard Example',
  render: () => (
    <Stack gap={3}>
      <ServiceHealthIndicator
        state="healthy"
        serviceName="Azure DevOps"
        showLabel
      />
      <ServiceHealthIndicator
        state="unavailable"
        serviceName="Azure OpenAI"
        showLabel
        showReason
        reason="API key invalid or expired"
      />
    </Stack>
  ),
}

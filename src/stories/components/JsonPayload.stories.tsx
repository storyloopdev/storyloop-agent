import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { JsonPayload } from '@/components/json-payload'

const meta = {
  title: 'Components/JsonPayload',
  component: JsonPayload,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Collapsible JSON payload viewer with syntax highlighting. Designed for log entries - compact by default, expandable on click.',
      },
    },
    backgrounds: {
      default: 'light',
    },
  },
  tags: ['autodocs'],
  argTypes: {
    data: {
      control: 'object',
      description: 'JSON data to display',
    },
  },
} satisfies Meta<typeof JsonPayload>

export default meta
type Story = StoryObj<typeof meta>

export const SimpleObject: Story = {
  args: {
    data: {
      taskId: '2b87f9f9-6956-4d04-a1cb-68b287bcce5e',
      taskType: 'fetcher',
      status: 'completed',
    },
  },
}

export const NestedObject: Story = {
  args: {
    data: {
      version: '1.0.0',
      activeTasks: 2,
      maxConcurrentTasks: 5,
      memory: {
        heapUsed: 45678912,
        heapTotal: 67890123,
        external: 1234567,
      },
      uptime: 3600.5,
    },
  },
}

export const WithArray: Story = {
  args: {
    data: {
      taskId: 'abc-123',
      errors: [
        'Connection timeout',
        'Rate limit exceeded',
        'Invalid response format',
      ],
      retryCount: 3,
    },
  },
}

export const TaskStartedPayload: Story = {
  args: {
    data: {
      taskId: '2b87f9f9-6956-4d04-a1cb-68b287bcce5e',
      taskType: 'fetcher',
    },
  },
}

export const TaskFailedPayload: Story = {
  args: {
    data: {
      taskId: '2b87f9f9-6956-4d04-a1cb-68b287bcce5e',
      taskType: 'fetcher',
      error: 'The operation was aborted due to timeout',
      stack: 'Error: The operation was aborted due to timeout\n    at FetcherHandler.execute',
    },
  },
}

export const HeartbeatPayload: Story = {
  args: {
    data: {
      version: '1.2.0',
      activeTasks: 1,
      maxConcurrentTasks: 5,
      uptime: 7200.123,
      memory: {
        rss: 89012345,
        heapTotal: 67890123,
        heapUsed: 45678912,
        external: 1234567,
      },
    },
  },
}

export const LargePayload: Story = {
  args: {
    data: {
      candidates: [
        { id: 'c1', title: 'User Story 1', status: 'pending' },
        { id: 'c2', title: 'User Story 2', status: 'completed' },
        { id: 'c3', title: 'Bug Fix 1', status: 'failed' },
      ],
      syncResult: {
        created: 15,
        updated: 42,
        skipped: 3,
        errors: 0,
      },
      duration_ms: 4523,
      timestamp: '2024-01-15T14:30:00.000Z',
    },
  },
}

export const EmptyPayload: Story = {
  args: {
    data: {},
  },
}

export const NullPayload: Story = {
  args: {
    data: null,
  },
}

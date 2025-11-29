import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { JsonPayload } from '@/components/json-payload'
import { cn } from '@/lib/utils'
import { formatCompactTime, formatFullDate } from '@/lib/utils/date-formatting'

// Reusable log entry types (mirrors the agent-logs-viewer types)
type SignalCategory = 'event' | 'log'
type SignalSeverity = 'debug' | 'info' | 'warn' | 'error'

interface LogEntry {
  id: string
  category: SignalCategory | null
  signal_type: string
  severity: SignalSeverity | null
  message: string | null
  payload: Record<string, unknown> | null
  received_at: string
}

// Helper functions (mirrors agent-logs-viewer)
function getSeverityStyles(severity: SignalSeverity | null): string {
  switch (severity) {
    case 'error':
      return 'border-l-red-400 text-red-600'
    case 'warn':
      return 'border-l-amber-400 text-amber-600'
    case 'info':
      return 'border-l-blue-400 text-blue-600'
    case 'debug':
      return 'border-l-neutral-300 text-neutral-500'
    default:
      return 'border-l-neutral-200 text-neutral-400'
  }
}

function formatEventType(signalType: string): string {
  return signalType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

// Standalone LogEntry component for stories
function LogEntryRow({ log }: { log: LogEntry }) {
  const severityStyles = getSeverityStyles(log.severity)

  return (
    <div
      className={cn(
        'px-2 py-1.5 border-l-2 hover:bg-neutral-50 transition-colors font-mono text-xs',
        severityStyles.split(' ')[0]
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className="text-neutral-400 w-8 shrink-0 text-right tabular-nums"
          title={formatFullDate(log.received_at)}
        >
          {formatCompactTime(log.received_at)}
        </span>

        {log.severity && (
          <span
            className={cn(
              'w-10 shrink-0 uppercase font-medium tabular-nums',
              severityStyles.split(' ')[1]
            )}
          >
            {log.severity}
          </span>
        )}

        <span className="text-neutral-600 shrink-0">
          {formatEventType(log.signal_type)}
        </span>

        {log.message && (
          <span className="text-neutral-800 flex-1 truncate" title={log.message}>
            {log.message}
          </span>
        )}

        {log.payload && Object.keys(log.payload).length > 0 && (
          <JsonPayload data={log.payload} className="shrink-0" />
        )}
      </div>
    </div>
  )
}

// Generate timestamps relative to now
const now = new Date()
const minutesAgo = (mins: number) => new Date(now.getTime() - mins * 60 * 1000).toISOString()
const hoursAgo = (hrs: number) => new Date(now.getTime() - hrs * 60 * 60 * 1000).toISOString()

const meta = {
  title: 'Components/LogEntry',
  component: LogEntryRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Dense, scannable log entry row with subtle severity indicators. Uses left border color and muted text instead of loud badges.',
      },
    },
    backgrounds: {
      default: 'light',
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="border rounded-md bg-white overflow-hidden max-w-4xl">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LogEntryRow>

export default meta
type Story = StoryObj<typeof meta>

export const ErrorLog: Story = {
  args: {
    log: {
      id: '1',
      category: 'event',
      signal_type: 'task_failed',
      severity: 'error',
      message: 'The operation was aborted due to timeout',
      payload: {
        taskId: '2b87f9f9-6956-4d04-a1cb-68b287bcce5e',
        taskType: 'fetcher',
        error: 'Connection timeout after 30000ms',
      },
      received_at: minutesAgo(5),
    },
  },
}

export const WarningLog: Story = {
  args: {
    log: {
      id: '2',
      category: 'log',
      signal_type: 'log',
      severity: 'warn',
      message: 'Rate limit approaching: 85% of hourly quota used',
      payload: {
        currentUsage: 85,
        limit: 100,
        resetIn: '15 minutes',
      },
      received_at: minutesAgo(12),
    },
  },
}

export const InfoLog: Story = {
  args: {
    log: {
      id: '3',
      category: 'log',
      signal_type: 'log',
      severity: 'info',
      message: 'Successfully synced 42 work items from Azure DevOps',
      payload: {
        created: 5,
        updated: 37,
        skipped: 0,
      },
      received_at: hoursAgo(1),
    },
  },
}

export const DebugLog: Story = {
  args: {
    log: {
      id: '4',
      category: 'log',
      signal_type: 'log',
      severity: 'debug',
      message: 'Processing batch 3 of 5',
      payload: {
        batchSize: 100,
        processed: 300,
        total: 500,
      },
      received_at: hoursAgo(2),
    },
  },
}

export const HeartbeatEvent: Story = {
  args: {
    log: {
      id: '5',
      category: 'event',
      signal_type: 'heartbeat',
      severity: null,
      message: null,
      payload: {
        version: '1.2.0',
        activeTasks: 1,
        maxConcurrentTasks: 5,
        uptime: 7200,
      },
      received_at: minutesAgo(1),
    },
  },
}

export const TaskStartedEvent: Story = {
  args: {
    log: {
      id: '6',
      category: 'event',
      signal_type: 'task_started',
      severity: null,
      message: null,
      payload: {
        taskId: '2b87f9f9-6956-4d04-a1cb-68b287bcce5e',
        taskType: 'fetcher',
      },
      received_at: hoursAgo(8),
    },
  },
}

export const TaskCompletedEvent: Story = {
  args: {
    log: {
      id: '7',
      category: 'event',
      signal_type: 'task_completed',
      severity: null,
      message: null,
      payload: {
        taskId: '2b87f9f9-6956-4d04-a1cb-68b287bcce5e',
        taskType: 'fetcher',
        result: {
          synced: 42,
          duration_ms: 3500,
        },
      },
      received_at: hoursAgo(8),
    },
  },
}

export const AgentStartingEvent: Story = {
  args: {
    log: {
      id: '8',
      category: 'event',
      signal_type: 'agent_starting',
      severity: null,
      message: 'Agent starting up',
      payload: {
        version: '1.2.0',
        nodeVersion: 'v20.10.0',
        platform: 'win32',
      },
      received_at: hoursAgo(9),
    },
  },
}

// Multiple logs in context
export const LogsList: StoryObj = {
  render: () => (
    <div className="divide-y divide-neutral-100">
      <LogEntryRow
        log={{
          id: '1',
          category: 'event',
          signal_type: 'task_started',
          severity: null,
          message: null,
          payload: { taskId: 'abc-123', taskType: 'fetcher' },
          received_at: minutesAgo(2),
        }}
      />
      <LogEntryRow
        log={{
          id: '2',
          category: 'log',
          signal_type: 'log',
          severity: 'info',
          message: 'Fetching work items from Azure DevOps',
          payload: null,
          received_at: minutesAgo(2),
        }}
      />
      <LogEntryRow
        log={{
          id: '3',
          category: 'log',
          signal_type: 'log',
          severity: 'debug',
          message: 'Processing batch 1 of 3',
          payload: { batchSize: 100 },
          received_at: minutesAgo(2),
        }}
      />
      <LogEntryRow
        log={{
          id: '4',
          category: 'log',
          signal_type: 'log',
          severity: 'warn',
          message: 'Work item 1234 has incomplete acceptance criteria',
          payload: null,
          received_at: minutesAgo(1),
        }}
      />
      <LogEntryRow
        log={{
          id: '5',
          category: 'event',
          signal_type: 'task_completed',
          severity: null,
          message: null,
          payload: { taskId: 'abc-123', result: { synced: 42 } },
          received_at: minutesAgo(1),
        }}
      />
    </div>
  ),
}

// Error scenario
export const ErrorScenario: StoryObj = {
  render: () => (
    <div className="divide-y divide-neutral-100">
      <LogEntryRow
        log={{
          id: '1',
          category: 'event',
          signal_type: 'task_started',
          severity: null,
          message: null,
          payload: { taskId: 'xyz-789', taskType: 'fetcher' },
          received_at: hoursAgo(8),
        }}
      />
      <LogEntryRow
        log={{
          id: '2',
          category: 'log',
          signal_type: 'log',
          severity: 'error',
          message: 'Failed to connect to Azure DevOps API',
          payload: { statusCode: 503, retryIn: '30s' },
          received_at: hoursAgo(8),
        }}
      />
      <LogEntryRow
        log={{
          id: '3',
          category: 'event',
          signal_type: 'task_failed',
          severity: 'error',
          message: 'The operation was aborted due to timeout',
          payload: {
            taskId: 'xyz-789',
            taskType: 'fetcher',
            error: 'Connection timeout after 30000ms',
          },
          received_at: hoursAgo(8),
        }}
      />
    </div>
  ),
}

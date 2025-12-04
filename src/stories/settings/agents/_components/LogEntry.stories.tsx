import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { cn } from '@shared/utils'
import { formatLogTimestamp, formatFullDate } from '@/lib/utils/date-formatting'

// Reusable log entry types (mirrors logs-tab.tsx)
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

// Helper functions (mirrors logs-tab.tsx)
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

/**
 * Flatten nested objects into dot-notation key=value pairs
 */
function flattenPayload(
  obj: Record<string, unknown>,
  prefix = ''
): Array<{ key: string; value: string }> {
  const result: Array<{ key: string; value: string }> = []

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key

    if (value === null || value === undefined) {
      result.push({ key: fullKey, value: 'null' })
    } else if (typeof value === 'boolean' || typeof value === 'number') {
      result.push({ key: fullKey, value: String(value) })
    } else if (typeof value === 'string') {
      const display = value.length > 60 ? `${value.slice(0, 60)}…` : value
      result.push({ key: fullKey, value: `"${display}"` })
    } else if (Array.isArray(value)) {
      result.push({ key: fullKey, value: `[${value.length} items]` })
    } else if (typeof value === 'object') {
      if (prefix.split('.').length < 2) {
        result.push(...flattenPayload(value as Record<string, unknown>, fullKey))
      } else {
        result.push({ key: fullKey, value: `{${Object.keys(value).length} keys}` })
      }
    }
  }

  return result
}

// Standalone LogEntry component for stories (simplified - no expand in static stories)
function LogEntryRow({ log }: { log: LogEntry }) {
  const severityStyles = getSeverityStyles(log.severity)
  const payloadPairs = log.payload ? flattenPayload(log.payload) : []

  return (
    <div
      className={cn(
        'px-2 py-1.5 border-l-2 hover:bg-neutral-50 transition-colors font-mono text-xs',
        severityStyles.split(' ')[0]
      )}
    >
      <div className="flex items-start gap-2">
        {/* Timestamp - absolute time */}
        <span
          className="text-neutral-400 shrink-0 tabular-nums"
          title={formatFullDate(log.received_at)}
        >
          {formatLogTimestamp(log.received_at)}
        </span>

        {log.severity && (
          <span
            className={cn(
              'w-10 shrink-0 uppercase font-medium',
              severityStyles.split(' ')[1]
            )}
          >
            {log.severity}
          </span>
        )}

        <span className="text-neutral-600 shrink-0 font-medium">
          {formatEventType(log.signal_type)}
        </span>

        {log.message && (
          <span className="text-neutral-800 shrink-0 max-w-xs truncate">
            {log.message}
          </span>
        )}

        {/* Inline flattened payload */}
        {payloadPairs.length > 0 && (
          <span className="text-neutral-500 flex-1 truncate">
            {payloadPairs.slice(0, 5).map(({ key, value }, i) => (
              <span key={key}>
                {i > 0 && ' '}
                <span className="text-neutral-400">{key}</span>
                <span className="text-neutral-300">=</span>
                <span className="text-neutral-600">{value}</span>
              </span>
            ))}
            {payloadPairs.length > 5 && (
              <span className="text-neutral-400"> +{payloadPairs.length - 5}</span>
            )}
          </span>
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
  title: 'Settings/Agents/LogEntry (Pattern)',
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

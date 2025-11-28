import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Database, Cloud, Bot } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/card'
import { Stack, Inline } from '@/components/layout'
import { Button } from '@/components/button'
import { Text } from '@/components/typography'
import { cn } from '@/lib/utils'

/**
 * Static demonstration component for Storybook
 * The actual HealthCheck component uses server actions that can't run in Storybook
 */
type CheckState = 'idle' | 'checking' | 'success' | 'error' | 'skipped'

// Status configuration (matches health-check.tsx)
const checkStatusConfig = {
  idle: {
    dotColor: 'bg-neutral-300',
    textColor: 'text-neutral-600',
    bgColor: '',
    label: 'Not checked',
  },
  checking: {
    dotColor: 'bg-blue-500',
    textColor: 'text-blue-600',
    bgColor: '',
    label: 'Checking...',
  },
  success: {
    dotColor: 'bg-green-500',
    textColor: 'text-green-600',
    bgColor: 'bg-green-50/50 dark:bg-green-950/20',
    label: 'Connected',
  },
  error: {
    dotColor: 'bg-red-500',
    textColor: 'text-red-600',
    bgColor: 'bg-red-50/50 dark:bg-red-950/20',
    label: 'Failed',
  },
  skipped: {
    dotColor: 'bg-neutral-300',
    textColor: 'text-neutral-500',
    bgColor: '',
    label: 'Not configured',
  },
}

interface StaticCheckRowProps {
  icon: LucideIcon
  label: string
  description: string
  state: CheckState
  message?: string
}

interface StaticCheckRowInternalProps extends StaticCheckRowProps {
  /** Set to true to show "Retrying..." state (simulates retry after error) */
  isRetrying?: boolean
}

function StaticCheckRow({
  icon: Icon,
  label,
  description,
  state,
  message,
  isRetrying = false,
}: StaticCheckRowInternalProps) {
  const config = checkStatusConfig[state]

  // Button only shows on error OR when retrying after an error
  const showRetryButton = state === 'error' || isRetrying

  return (
    <div className={cn('rounded-lg border transition-colors', config.bgColor)}>
      {/* Main row */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Status dot - consistent size, color indicates state */}
          <span className={cn('h-2 w-2 shrink-0 rounded-full', config.dotColor)} />

          {/* Icon + Label */}
          <Icon className="h-5 w-5 shrink-0 text-neutral-500" />
          <div className="min-w-0 flex-1">
            <span className="text-sm font-medium">{label}</span>
            <div className="text-xs text-neutral-500">{description}</div>
          </div>
        </div>

        {/* Status + Action */}
        <div className="ml-4 flex shrink-0 items-center gap-3">
          <span className={cn('text-xs font-medium', config.textColor)}>
            {config.label}
          </span>

          {/* Per-item retry button - only shows on error or during retry */}
          {showRetryButton && (
            <Button size="sm" variant="outline" disabled={isRetrying}>
              {isRetrying ? 'Retrying...' : 'Retry'}
            </Button>
          )}
        </div>
      </div>

      {/* Error detail row */}
      {state === 'error' && message && (
        <div className="border-t px-4 pb-3 pt-2">
          <p className="text-xs text-red-600 dark:text-red-400">{message}</p>
        </div>
      )}
    </div>
  )
}

interface HealthCheckDisplayProps {
  dbState: CheckState
  adoState: CheckState
  openAIState: CheckState
  dbMessage?: string
  adoMessage?: string
  openAIMessage?: string
}

function HealthCheckDisplay({
  dbState,
  adoState,
  openAIState,
  dbMessage,
  adoMessage,
  openAIMessage,
}: HealthCheckDisplayProps) {
  const allPassed =
    dbState === 'success' &&
    adoState === 'success' &&
    (openAIState === 'success' || openAIState === 'skipped')

  return (
    <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold">
          System Status
        </CardTitle>
        <CardDescription>
          Checking service connections
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Check Rows */}
        <StaticCheckRow
          icon={Database}
          label="Database"
          description="Supabase connection"
          state={dbState}
          message={dbMessage}
        />

        <StaticCheckRow
          icon={Cloud}
          label="Azure DevOps"
          description="Service connection"
          state={adoState}
          message={adoMessage}
        />

        <StaticCheckRow
          icon={Bot}
          label="Azure OpenAI"
          description="Service connection"
          state={openAIState}
          message={openAIMessage}
        />
      </CardContent>

      {/* Footer - only show Continue when all pass */}
      {allPassed && (
        <CardFooter className="border-t pt-4">
          <Inline justify="end" className="w-full">
            <Button>Continue</Button>
          </Inline>
        </CardFooter>
      )}
    </Card>
  )
}

const meta = {
  title: 'Components/HealthCheck',
  component: HealthCheckDisplay,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'System status component that verifies service connections in real-time. Shown when no work items are available or in error states. Features per-item retry buttons.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    dbState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'skipped'],
      description: 'Database connection state',
    },
    adoState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'skipped'],
      description: 'Azure DevOps connection state',
    },
    openAIState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'skipped'],
      description: 'Azure OpenAI connection state',
    },
  },
} satisfies Meta<typeof HealthCheckDisplay>

export default meta
type Story = StoryObj<typeof meta>

export const Checking: Story = {
  args: {
    dbState: 'checking',
    adoState: 'checking',
    openAIState: 'checking',
  },
}

export const AllPassed: Story = {
  args: {
    dbState: 'success',
    adoState: 'success',
    openAIState: 'success',
  },
}

export const AllPassedOpenAISkipped: Story = {
  args: {
    dbState: 'success',
    adoState: 'success',
    openAIState: 'skipped',
  },
}

export const DatabaseError: Story = {
  args: {
    dbState: 'error',
    adoState: 'success',
    openAIState: 'skipped',
    dbMessage: 'Database connection failed. The server may be temporarily unavailable.',
  },
}

export const ADOError: Story = {
  args: {
    dbState: 'success',
    adoState: 'error',
    openAIState: 'skipped',
    adoMessage: 'Invalid PAT token or insufficient permissions. Please verify your credentials.',
  },
}

export const OpenAIError: Story = {
  args: {
    dbState: 'success',
    adoState: 'success',
    openAIState: 'error',
    openAIMessage: 'Deployment "gpt-4" not found. Verify the deployment name matches your Azure OpenAI resource.',
  },
}

export const MultipleErrors: Story = {
  args: {
    dbState: 'success',
    adoState: 'error',
    openAIState: 'error',
    adoMessage: 'Azure DevOps connection timed out. The service may be unreachable or responding slowly.',
    openAIMessage: 'Invalid API key. Please check your Azure OpenAI API key and try again.',
  },
}

export const AllStates: Story = {
  args: {
    dbState: 'checking',
    adoState: 'checking',
    openAIState: 'checking',
  },
  render: () => (
    <Stack gap={8}>
      <Stack gap={2}>
        <Text variant="muted">Checking connections...</Text>
        <HealthCheckDisplay
          dbState="checking"
          adoState="checking"
          openAIState="checking"
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">All checks passed</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="success"
          openAIState="success"
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">With errors (per-item retry)</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="error"
          openAIState="skipped"
          adoMessage="Azure DevOps connection refused. The service may be down or the URL incorrect."
        />
      </Stack>
    </Stack>
  ),
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Database, Cloud, Bot, FileText } from 'lucide-react'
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
type CheckState = 'idle' | 'checking' | 'success' | 'error' | 'warning' | 'skipped'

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
  warning: {
    dotColor: 'bg-amber-500',
    textColor: 'text-amber-600',
    bgColor: 'bg-amber-50/50 dark:bg-amber-950/20',
    label: 'Unavailable',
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
  /** Optional services show warning instead of error - they don't block the user */
  isOptional?: boolean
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
  isOptional = false,
}: StaticCheckRowInternalProps) {
  // Optional services show warning instead of error (they don't block reviewing)
  const effectiveState = isOptional && state === 'error' ? 'warning' : state
  const config = checkStatusConfig[effectiveState]

  // Button only shows on error/warning OR when retrying after an error
  const showRetryButton = effectiveState === 'error' || effectiveState === 'warning' || isRetrying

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

          {/* Per-item retry button - only shows on error/warning or during retry */}
          {showRetryButton && (
            <Button size="sm" variant="outline" disabled={isRetrying}>
              {isRetrying ? 'Retrying...' : 'Retry'}
            </Button>
          )}
        </div>
      </div>

      {/* Error/Warning detail row */}
      {(effectiveState === 'error' || effectiveState === 'warning') && message && (
        <div className="border-t px-4 pb-3 pt-2">
          <p className={cn(
            'text-xs',
            effectiveState === 'error'
              ? 'text-red-600 dark:text-red-400'
              : 'text-amber-600 dark:text-amber-400'
          )}>
            {message}
          </p>
        </div>
      )}
    </div>
  )
}

interface HealthCheckDisplayProps {
  dbState: CheckState
  adoState: CheckState
  reviewFieldsState: CheckState
  openAIState?: CheckState
  dbMessage?: string
  adoMessage?: string
  reviewFieldsMessage?: string
  openAIMessage?: string
}

function HealthCheckDisplay({
  dbState,
  adoState,
  reviewFieldsState,
  openAIState,
  dbMessage,
  adoMessage,
  reviewFieldsMessage,
  openAIMessage,
}: HealthCheckDisplayProps) {
  // Only required services block the user - OpenAI is optional
  const allPassed =
    dbState === 'success' &&
    adoState === 'success' &&
    reviewFieldsState === 'success'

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
        {/* Required services */}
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
          icon={FileText}
          label="Review Fields"
          description="Field configuration"
          state={reviewFieldsState}
          message={reviewFieldsMessage}
        />

        {/* Optional services - only checked if required services have problems */}
        <StaticCheckRow
          icon={Bot}
          label="Azure OpenAI"
          description="Service connection"
          state={openAIState ?? 'idle'}
          message={openAIMessage}
          isOptional
        />
      </CardContent>

      {/* Footer - only show Continue when required services pass */}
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
      options: ['idle', 'checking', 'success', 'error', 'warning', 'skipped'],
      description: 'Database connection state',
    },
    adoState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'warning', 'skipped'],
      description: 'Azure DevOps connection state',
    },
    reviewFieldsState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'warning', 'skipped'],
      description: 'Review Fields configuration state',
    },
    openAIState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'warning', 'skipped'],
      description: 'Azure OpenAI connection state (optional - shows warning instead of error)',
    },
  },
} satisfies Meta<typeof HealthCheckDisplay>

export default meta
type Story = StoryObj<typeof meta>

export const Checking: Story = {
  args: {
    dbState: 'checking',
    adoState: 'checking',
    reviewFieldsState: 'checking',
    // OpenAI stays idle during initial checks (only checked if required fail)
  },
}

export const AllPassed: Story = {
  args: {
    dbState: 'success',
    adoState: 'success',
    reviewFieldsState: 'success',
    // OpenAI stays idle when all required pass (not checked)
  },
}

export const DatabaseError: Story = {
  args: {
    dbState: 'error',
    adoState: 'success',
    reviewFieldsState: 'success',
    openAIState: 'checking', // OpenAI now being checked due to required error
    dbMessage: 'Database connection failed. The server may be temporarily unavailable.',
  },
}

export const ADOError: Story = {
  args: {
    dbState: 'success',
    adoState: 'error',
    reviewFieldsState: 'success',
    openAIState: 'success', // OpenAI checked and passed
    adoMessage: 'Invalid PAT token or insufficient permissions. Please verify your credentials.',
  },
}

export const ADOErrorWithOpenAIWarning: Story = {
  name: 'ADO Error + OpenAI Warning',
  args: {
    dbState: 'success',
    adoState: 'error',
    reviewFieldsState: 'success',
    openAIState: 'error', // Will display as warning due to isOptional
    adoMessage: 'Azure DevOps connection timed out.',
    openAIMessage: 'Azure OpenAI connection failed. Check your network connection and the service URL.',
  },
}

export const MultipleErrors: Story = {
  args: {
    dbState: 'success',
    adoState: 'error',
    reviewFieldsState: 'error',
    openAIState: 'error', // Will display as warning
    adoMessage: 'Azure DevOps connection timed out. The service may be unreachable or responding slowly.',
    reviewFieldsMessage: 'No review fields configured.',
    openAIMessage: 'Invalid API key. Please check your Azure OpenAI API key and try again.',
  },
}

export const AllStates: Story = {
  args: {
    dbState: 'checking',
    adoState: 'checking',
    reviewFieldsState: 'checking',
  },
  render: () => (
    <Stack gap={8}>
      <Stack gap={2}>
        <Text variant="muted">Checking required (OpenAI idle - not checked yet)</Text>
        <HealthCheckDisplay
          dbState="checking"
          adoState="checking"
          reviewFieldsState="checking"
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">All passed (OpenAI still idle - not checked)</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="success"
          reviewFieldsState="success"
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">Required error - OpenAI now checked, shows warning</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="error"
          reviewFieldsState="success"
          openAIState="error"
          adoMessage="Azure DevOps connection refused. The service may be down or the URL incorrect."
          openAIMessage="Azure OpenAI connection failed. Check your network connection and the service URL."
        />
      </Stack>
    </Stack>
  ),
}

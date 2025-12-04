import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Database, Cloud, Bot, FileText, FolderOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/card'
import { Stack } from '@/components/layout'
import { Button } from '@/components/button'
import { Text } from '@/components/typography'
import { cn } from '@shared/utils'

/**
 * Static demonstration component for Storybook
 * The actual HealthCheck component uses server actions that can't run in Storybook
 */
type CheckState = 'idle' | 'checking' | 'success' | 'error' | 'warning' | 'skipped' | 'info'
type CheckCategory = 'service' | 'data'

// Base status styling (colors, backgrounds) - matches health-check.tsx
const statusStyles = {
  idle: { dotColor: 'bg-neutral-300', textColor: 'text-neutral-600', bgColor: '' },
  checking: { dotColor: 'bg-blue-500', textColor: 'text-blue-600', bgColor: '' },
  success: { dotColor: 'bg-green-500', textColor: 'text-green-600', bgColor: 'bg-green-50/50 dark:bg-green-950/20' },
  error: { dotColor: 'bg-red-500', textColor: 'text-red-600', bgColor: 'bg-red-50/50 dark:bg-red-950/20' },
  warning: { dotColor: 'bg-amber-500', textColor: 'text-amber-600', bgColor: 'bg-amber-50/50 dark:bg-amber-950/20' },
  skipped: { dotColor: 'bg-neutral-300', textColor: 'text-neutral-500', bgColor: '' },
  info: { dotColor: 'bg-blue-500', textColor: 'text-blue-600', bgColor: '' },
}

// Labels differ by category
const statusLabels: Record<CheckCategory, Record<CheckState, string>> = {
  service: {
    idle: 'Not checked',
    checking: 'Checking...',
    success: 'Connected',
    error: 'Failed',
    warning: 'Unavailable',
    skipped: 'Not configured',
    info: 'Info',
  },
  data: {
    idle: 'Not checked',
    checking: 'Checking...',
    success: 'Empty',
    error: 'Failed',
    warning: 'Issue',
    skipped: 'Skipped',
    info: '', // No label - description shows the count
  },
}

function getStatusConfig(state: CheckState, category: CheckCategory) {
  return {
    ...statusStyles[state],
    label: statusLabels[category][state],
  }
}

interface StaticCheckRowProps {
  icon: LucideIcon
  label: string
  description: string
  state: CheckState
  message?: string
  /** Category determines status labels (service vs data) */
  category?: CheckCategory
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
  category = 'service',
  isOptional = false,
}: StaticCheckRowInternalProps) {
  // Optional services show warning instead of error (they don't block reviewing)
  const effectiveState = isOptional && state === 'error' ? 'warning' : state
  const config = getStatusConfig(effectiveState, category)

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
  dataState?: CheckState
  dbMessage?: string
  adoMessage?: string
  reviewFieldsMessage?: string
  openAIMessage?: string
  dataMessage?: string
  pendingCount?: number
}

function HealthCheckDisplay({
  dbState,
  adoState,
  reviewFieldsState,
  openAIState,
  dataState = 'success',
  dbMessage,
  adoMessage,
  reviewFieldsMessage,
  openAIMessage,
  dataMessage,
  pendingCount = 0,
}: HealthCheckDisplayProps) {
  return (
    <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-neutral-900/90">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold">
          System Status
        </CardTitle>
        <CardDescription>
          Verifying application and service status
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Application section - configuration and data state */}
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Application
          </h3>

          {/* Pending Items - purely informational, shows queue count */}
          <StaticCheckRow
            icon={FolderOpen}
            label="Pending Items"
            description={pendingCount > 0 ? `${pendingCount.toLocaleString()} item${pendingCount > 1 ? 's' : ''} in queue` : 'No items in queue'}
            state={dataState}
            message={dataMessage}
            category="data"
          />

          {/* Review Fields - configuration state, shows warning not error */}
          <StaticCheckRow
            icon={FileText}
            label="Review Fields"
            description="Field configuration"
            state={reviewFieldsState}
            message={reviewFieldsMessage}
            category="service"
            isOptional
          />
        </div>

        {/* Services section */}
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Services
          </h3>

          <StaticCheckRow
            icon={Database}
            label="Database"
            description="Supabase connection"
            state={dbState}
            message={dbMessage}
            category="service"
          />

          <StaticCheckRow
            icon={Cloud}
            label="Azure DevOps"
            description="Service connection"
            state={adoState}
            message={adoMessage}
            category="service"
          />

          {/* Optional services - only checked if required services have problems */}
          <StaticCheckRow
            icon={Bot}
            label="Azure OpenAI"
            description="Service connection"
            state={openAIState ?? 'idle'}
            message={openAIMessage}
            category="service"
            isOptional
          />
        </div>
      </CardContent>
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
    dataState: {
      control: 'select',
      options: ['idle', 'checking', 'success', 'error', 'warning', 'skipped', 'info'],
      description: 'Pending items data state (info = has items, success = empty queue)',
    },
    pendingCount: {
      control: 'number',
      description: 'Number of pending items (0 = empty)',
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

export const WithPendingItems: Story = {
  name: 'With Pending Items',
  args: {
    dbState: 'success',
    adoState: 'success',
    reviewFieldsState: 'success',
    dataState: 'info',
    pendingCount: 12,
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
        <Text variant="muted">Checking (data state = checking)</Text>
        <HealthCheckDisplay
          dbState="checking"
          adoState="checking"
          reviewFieldsState="checking"
          dataState="checking"
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">All services passed, no pending items (data state = success/empty)</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="success"
          reviewFieldsState="success"
          dataState="success"
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">All services passed, has pending items (data state = info)</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="success"
          reviewFieldsState="success"
          dataState="info"
          pendingCount={5}
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">Service error - OpenAI checked, shows warning</Text>
        <HealthCheckDisplay
          dbState="success"
          adoState="error"
          reviewFieldsState="success"
          openAIState="error"
          dataState="info"
          pendingCount={3}
          adoMessage="Azure DevOps connection refused. The service may be down or the URL incorrect."
          openAIMessage="Azure OpenAI connection failed. Check your network connection and the service URL."
        />
      </Stack>
    </Stack>
  ),
}

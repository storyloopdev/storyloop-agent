'use client'

import * as React from 'react'
import { AlertCircle, CheckCircle, AlertTriangle, Info } from 'lucide-react'
import { cn } from '@shared/utils'
import { toast as sonnerToast } from 'sonner'

export type NotificationType = 'error' | 'success' | 'warning' | 'info'

interface NotificationProps {
  type: NotificationType
  message: string
  id?: string
  className?: string
}

const notificationConfig: Record<
  NotificationType,
  {
    icon: React.ComponentType<{ className?: string }>
    inlineStyles: {
      border: string
      bg: string
      text: string
      icon: string
    }
    toastVariant: 'error' | 'success' | 'warning' | 'info'
  }
> = {
  error: {
    icon: AlertCircle,
    inlineStyles: {
      border: 'border-error-border',
      bg: 'bg-error-muted',
      text: 'text-error-foreground',
      icon: 'text-error',
    },
    toastVariant: 'error',
  },
  success: {
    icon: CheckCircle,
    inlineStyles: {
      border: 'border-success-border',
      bg: 'bg-success-muted',
      text: 'text-success-foreground',
      icon: 'text-success',
    },
    toastVariant: 'success',
  },
  warning: {
    icon: AlertTriangle,
    inlineStyles: {
      border: 'border-warning-border',
      bg: 'bg-warning-muted',
      text: 'text-warning-foreground',
      icon: 'text-warning',
    },
    toastVariant: 'warning',
  },
  info: {
    icon: Info,
    inlineStyles: {
      border: 'border-blue-200',
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      icon: 'text-blue-600',
    },
    toastVariant: 'info',
  },
}

/**
 * Inline notification component for persistent feedback (form errors, warnings, info).
 * For toast notifications (action feedback), use the `notify` helper functions instead.
 *
 * @example
 * // Inline notification (for form errors, persistent feedback)
 * <Notification type="error" message="Email is required" />
 *
 * @example
 * // For toast notifications, use imperative calls:
 * import { notify } from '@/components/notification'
 * notify.success('Invitation sent')
 */
export function Notification({
  type,
  message,
  id,
  className,
}: NotificationProps) {
  const config = notificationConfig[type]
  const Icon = config.icon

  // Render as inline notification box
  return (
    <div
      id={id}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        config.inlineStyles.border,
        config.inlineStyles.bg,
        className
      )}
    >
      <div className="flex items-start gap-2">
        <Icon
          className={cn('h-4 w-4 mt-0.5 flex-shrink-0', config.inlineStyles.icon)}
          aria-hidden="true"
        />
        <span className={config.inlineStyles.text}>{message}</span>
      </div>
    </div>
  )
}

/**
 * Imperative helper functions for toast notifications.
 * Call these from useEffect hooks or event handlers.
 *
 * @example
 * import { notify } from '@/components/notification'
 *
 * // In event handler
 * const handleSubmit = () => {
 *   notify.success('Changes saved')
 * }
 *
 * // In useEffect
 * useEffect(() => {
 *   if (state.success) {
 *     notify.success('Invitation sent')
 *   }
 * }, [state.success])
 */
export const notify = {
  error: (message: string) => {
    sonnerToast.error(message)
  },
  success: (message: string) => {
    sonnerToast.success(message)
  },
  warning: (message: string) => {
    sonnerToast.warning(message)
  },
  info: (message: string) => {
    sonnerToast.info(message)
  },
}


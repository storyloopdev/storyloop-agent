'use client'

import * as React from 'react'
import { AlertCircle, CheckCircle, AlertTriangle, Info } from 'lucide-react'
import { cn } from '@shared/utils'
import { toast as sonnerToast } from 'sonner'

export type NotificationType = 'error' | 'success' | 'warning' | 'info'
export type NotificationMode = 'inline' | 'toast'

interface NotificationProps {
  type: NotificationType
  message: string
  mode?: NotificationMode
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
      border: 'border-red-200',
      bg: 'bg-red-50',
      text: 'text-red-800',
      icon: 'text-red-600',
    },
    toastVariant: 'error',
  },
  success: {
    icon: CheckCircle,
    inlineStyles: {
      border: 'border-green-200',
      bg: 'bg-green-50',
      text: 'text-green-800',
      icon: 'text-green-600',
    },
    toastVariant: 'success',
  },
  warning: {
    icon: AlertTriangle,
    inlineStyles: {
      border: 'border-amber-200',
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      icon: 'text-amber-600',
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
 * Unified notification component supporting both inline and toast modes
 * 
 * @example
 * // Inline notification (for form errors, persistent feedback)
 * <Notification type="error" message="Email is required" mode="inline" />
 * 
 * @example
 * // Toast notification (for action feedback)
 * <Notification type="success" message="Invitation sent" mode="toast" />
 */
export function Notification({
  type,
  message,
  mode = 'inline',
  id,
  className,
}: NotificationProps) {
  const config = notificationConfig[type]
  const Icon = config.icon

  // Toast mode: use sonner toast
  if (mode === 'toast') {
    switch (config.toastVariant) {
      case 'error':
        sonnerToast.error(message)
        return null
      case 'success':
        sonnerToast.success(message)
        return null
      case 'warning':
        sonnerToast.warning(message)
        return null
      case 'info':
        sonnerToast.info(message)
        return null
    }
  }

  // Inline mode: render as muted notification box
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
 * Convenience functions for common notification patterns
 * These are helper functions that trigger notifications directly
 * For toast mode: triggers toast immediately
 * For inline mode: returns null (caller should use <Notification /> component directly)
 */
export const notify = {
  error: (message: string, mode: NotificationMode = 'toast') => {
    if (mode === 'toast') {
      sonnerToast.error(message)
    }
    // For inline mode, caller should use <Notification type="error" message={message} mode="inline" />
    return null
  },
  success: (message: string, mode: NotificationMode = 'toast') => {
    if (mode === 'toast') {
      sonnerToast.success(message)
    }
    return null
  },
  warning: (message: string, mode: NotificationMode = 'toast') => {
    if (mode === 'toast') {
      sonnerToast.warning(message)
    }
    return null
  },
  info: (message: string, mode: NotificationMode = 'toast') => {
    if (mode === 'toast') {
      sonnerToast.info(message)
    }
    return null
  },
}


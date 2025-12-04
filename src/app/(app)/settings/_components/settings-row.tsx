import * as React from 'react'
import { cn } from '@shared/utils'

export interface SettingsRowProps {
  /** Label text displayed on the left */
  label: string
  /** Optional description below the label (can be string or JSX) */
  description?: React.ReactNode
  /** The control element (input, dropdown, button, etc.) displayed on the right */
  children: React.ReactNode
  /** Additional className for the row container */
  className?: string
  /** When true, content spans full width below the label instead of side-by-side */
  fullWidth?: boolean
}

/**
 * A two-column settings row with label/description on the left and control on the right.
 * Follows Linear's settings design pattern.
 */
export function SettingsRow({
  label,
  description,
  children,
  className,
  fullWidth = false,
}: SettingsRowProps) {
  if (fullWidth) {
    return (
      <div className="py-4 border-b border-border/40 last:border-b-0">
        {label && (
          <div className="text-sm font-medium text-foreground">{label}</div>
        )}
        {description && (
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        )}
        <div
          className={cn(
            'w-full',
            label || description ? 'mt-3' : '',
            className
          )}
        >
          {children}
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex items-start justify-between gap-8 py-4',
        'border-b border-border/40 last:border-b-0',
        className
      )}
    >
      {/* Left side: label and description */}
      <div className="flex-1 min-w-0">
        {label && (
          <div className="text-sm font-medium text-foreground">{label}</div>
        )}
        {description && (
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>

      {/* Right side: control */}
      <div className="flex-shrink-0 w-[280px]">{children}</div>
    </div>
  )
}

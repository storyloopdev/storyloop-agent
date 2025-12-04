import * as React from 'react'
import { cn } from '@shared/utils'

export interface SettingsCardProps {
  /** Optional id for scroll anchoring */
  id?: string
  /** Optional section title displayed above the card */
  title?: string
  /** Optional description below the title */
  description?: string
  /** Card content (typically SettingsRow components) */
  children: React.ReactNode
  /** Additional className for the card container */
  className?: string
}

/**
 * A subtle bordered container for grouping related settings.
 * Follows Linear's settings design pattern with light borders instead of heavy shadows.
 */
export function SettingsCard({
  id,
  title,
  description,
  children,
  className,
}: SettingsCardProps) {
  return (
    <div id={id} className={cn('space-y-3', id && 'scroll-mt-20')}>
      {/* Section header above the card */}
      {(title || description) && (
        <div>
          {title && (
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
          )}
          {description && (
            <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
      )}

      {/* Card container with subtle border */}
      <div
        className={cn(
          'rounded-lg border border-border/50 bg-card px-5',
          className
        )}
      >
        {children}
      </div>
    </div>
  )
}

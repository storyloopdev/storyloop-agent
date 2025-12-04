'use client'

import { Loader2 } from 'lucide-react'

/**
 * Reusable setting row with label, description, and control
 * Designed for consistent worker settings UI across the application
 *
 * @example
 * ```tsx
 * <SettingRow
 *   label="Sync interval"
 *   description="How often to check for changes"
 *   isPending={isPending}
 * >
 *   <SegmentedControl ... />
 * </SettingRow>
 * ```
 */
export interface SettingRowProps {
  /** Short label for the setting */
  label: string
  /** Brief description of what this setting controls */
  description: string
  /** The control element (SegmentedControl, Switch, etc.) */
  children: React.ReactNode
  /** Shows a loading spinner when true */
  isPending?: boolean
}

export function SettingRow({ label, description, children, isPending }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/40 px-3 py-2.5">
      <div className="min-w-0">
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {children}
        {isPending && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
      </div>
    </div>
  )
}

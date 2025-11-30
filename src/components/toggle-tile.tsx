import * as React from 'react'

import { cn } from '@shared/utils'

interface ToggleTileProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  checked: boolean
  title: string
  description?: string
}

export function ToggleTile({ checked, title, description, className, ...props }: ToggleTileProps) {
  return (
    <button
      type="button"
      role="switch"
      data-state={checked ? 'on' : 'off'}
      aria-checked={checked}
      aria-label={title}
      className={cn(
        'w-full rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ring focus-visible:ring-offset-2',
        checked
          ? 'border-border bg-muted text-foreground'
          : 'border-border bg-background text-foreground hover:bg-muted/50',
        className,
      )}
      {...props}
    >
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
    </button>
  )
}

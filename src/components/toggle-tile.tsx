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
        'w-full rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400',
        checked
          ? 'border-neutral-300 bg-neutral-100 text-neutral-900'
          : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50',
        className,
      )}
      {...props}
    >
      <div className="space-y-1">
        <p className="text-sm font-medium text-neutral-900">{title}</p>
        {description ? <p className="text-xs text-neutral-500">{description}</p> : null}
      </div>
    </button>
  )
}

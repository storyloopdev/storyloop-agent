'use client'

import { cn } from '@shared/utils'

interface Option {
  value: string
  label: string
  description?: string
  recommended?: boolean
}

interface SegmentedControlProps {
  options: Option[]
  value: string
  onChange: (value: string) => void
  className?: string
  disabled?: boolean
  variant?: 'default' | 'dark'
}

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  disabled = false,
  variant = 'default'
}: SegmentedControlProps) {
  return (
    <div className={cn(
      "inline-flex h-8 items-center rounded-md border p-0.5",
      variant === 'dark'
        ? "bg-zinc-600 border-zinc-500"
        : "bg-muted border-border",
      className
    )}>
      {options.map((option, index) => (
        <button
          key={option.value}
          onClick={() => !disabled && onChange(option.value)}
          disabled={disabled}
          className={cn(
            "relative inline-flex h-7 min-w-[60px] items-center justify-center rounded-sm px-3 text-sm font-medium transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-50",
            variant === 'dark'
              ? value === option.value
                ? "bg-zinc-700 text-zinc-50 shadow-sm"
                : "text-zinc-100 hover:text-white"
              : value === option.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            index !== 0 && "ml-0.5"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

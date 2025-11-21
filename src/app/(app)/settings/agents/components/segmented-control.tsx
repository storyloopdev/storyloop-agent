'use client'

import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'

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
}

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  disabled = false
}: SegmentedControlProps) {
  return (
    <div className={cn("inline-flex h-8 items-center rounded-md border bg-muted p-0.5", className)}>
      {options.map((option, index) => (
        <button
          key={option.value}
          onClick={() => !disabled && onChange(option.value)}
          disabled={disabled}
          className={cn(
            "relative inline-flex h-7 min-w-[60px] items-center justify-center rounded-sm px-3 text-xs font-medium transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-50",
            value === option.value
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
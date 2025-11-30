import * as React from 'react'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

/**
 * FilterChip - Gmail/Linear style filter chip for search refinement
 *
 * Design principles:
 * - Clean pill shape with subtle depth
 * - Clear active/inactive states
 * - Count badge as secondary visual element
 * - Smooth transitions and focus states
 * - Optional dismissible variant
 */

export interface FilterChipProps {
  /** Display label for the chip */
  label: string
  /** Optional count badge */
  count?: number
  /** Whether chip is currently selected */
  isActive?: boolean
  /** Click handler - toggles selection */
  onClick?: () => void
  /** Optional dismiss handler - shows X button when provided */
  onDismiss?: () => void
  /** Disabled state */
  disabled?: boolean
  /** Size variant */
  size?: 'sm' | 'md'
  /** Visual variant */
  variant?: 'default' | 'muted'
  /** Additional class names */
  className?: string
}

export function FilterChip({
  label,
  count,
  isActive = false,
  onClick,
  onDismiss,
  disabled = false,
  size = 'sm',
  variant = 'default',
  className,
}: FilterChipProps) {
  const handleDismiss = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDismiss?.()
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // Base styles - flat, no shadows
        'inline-flex items-center gap-1.5 rounded-full font-medium',
        'border transition-colors duration-100',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-1',
        'disabled:opacity-50 disabled:cursor-not-allowed',

        // Size variants
        size === 'sm' && 'px-2.5 py-0.5 text-xs',
        size === 'md' && 'px-3 py-1 text-sm',

        // Active state - subtle dark background, no shadows
        isActive && variant === 'default' && [
          'bg-neutral-800 border-neutral-800 text-white',
          'hover:bg-neutral-700 hover:border-neutral-700',
        ],

        // Active state - muted variant
        isActive && variant === 'muted' && [
          'bg-neutral-200 border-neutral-300 text-neutral-800',
          'hover:bg-neutral-300',
        ],

        // Inactive state - ghost-like, very subtle
        !isActive && variant === 'default' && [
          'bg-transparent border-neutral-300 text-neutral-600',
          'hover:bg-neutral-100 hover:border-neutral-400 hover:text-neutral-700',
        ],

        // Inactive state - muted variant
        !isActive && variant === 'muted' && [
          'bg-neutral-50 border-neutral-200 text-neutral-500',
          'hover:bg-neutral-100 hover:text-neutral-600',
        ],

        className
      )}
    >
      {/* Label */}
      <span className="truncate max-w-[150px]">{label}</span>

      {/* Count badge - subtle, understated */}
      {count !== undefined && (
        <span
          className={cn(
            'tabular-nums font-normal',
            size === 'sm' && 'text-[10px]',
            size === 'md' && 'text-xs',
            isActive ? 'text-neutral-400' : 'text-neutral-400'
          )}
        >
          {count.toLocaleString()}
        </span>
      )}

      {/* Dismiss button */}
      {onDismiss && (
        <span
          role="button"
          tabIndex={0}
          onClick={handleDismiss}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleDismiss(e as unknown as React.MouseEvent)
            }
          }}
          className={cn(
            'ml-0.5 -mr-0.5 rounded-full p-0.5',
            'hover:bg-black/10 transition-colors',
            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500'
          )}
        >
          <X className={cn(
            size === 'sm' && 'h-3 w-3',
            size === 'md' && 'h-3.5 w-3.5'
          )} />
          <span className="sr-only">Remove {label} filter</span>
        </span>
      )}
    </button>
  )
}

/**
 * FilterChipGroup - Container for multiple chips with proper spacing
 */
export interface FilterChipGroupProps {
  children: React.ReactNode
  className?: string
  /** Label shown before chips */
  label?: string
}

export function FilterChipGroup({ children, className, label }: FilterChipGroupProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {label && (
        <span className="text-xs text-neutral-500 mr-1">{label}</span>
      )}
      {children}
    </div>
  )
}

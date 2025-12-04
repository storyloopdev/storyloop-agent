import * as React from 'react'

import { cn } from '@shared/utils'

interface FieldBlockProps {
  id: string
  label: string
  required?: boolean
  helpText?: React.ReactNode
  error?: string
  children: React.ReactNode
  className?: string
}

export function FieldBlock({ id, label, required, helpText, error, children, className }: FieldBlockProps) {
  const helpTextId = helpText ? `${id}-help` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [helpTextId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
        {required && (
          <span className="text-red-500 ml-0.5" aria-label="required">
            *
          </span>
        )}
      </label>
      {React.cloneElement(children as React.ReactElement, {
        'aria-required': required,
        'aria-invalid': !!error,
        'aria-describedby': describedBy,
      } as any)}
      {helpText && (
        <p id={helpTextId} className="text-xs text-muted-foreground">
          {helpText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

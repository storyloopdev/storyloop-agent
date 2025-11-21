import * as React from 'react'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { cn } from '@shared/utils'

interface RevealableInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string
  label: string
  helpText?: string
  error?: string
  revealed?: boolean
  required?: boolean
}

export function RevealableInput({
  id,
  label,
  value,
  helpText,
  error,
  revealed = false,
  className,
  required,
  ...props
}: RevealableInputProps) {
  const [isRevealed, setIsRevealed] = React.useState(revealed)
  const helpTextId = helpText ? `${id}-help` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [helpTextId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="text-sm text-neutral-500">
        {label}
        {required && (
          <span className="text-red-500 ml-0.5" aria-label="required">
            *
          </span>
        )}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={isRevealed ? 'text' : 'password'}
          value={value}
          className="pr-16"
          autoComplete="off"
          aria-required={required}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          {...props}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsRevealed((prev) => !prev)}
          aria-pressed={isRevealed}
          aria-label={`${isRevealed ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          className="absolute right-1.5 top-1/2 h-7 -translate-y-1/2 px-2 text-xs text-neutral-600 hover:text-neutral-900"
        >
          {isRevealed ? 'Hide' : 'Show'}
        </Button>
      </div>
      {helpText && (
        <p id={helpTextId} className="text-xs text-neutral-500">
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

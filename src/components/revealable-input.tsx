import * as React from 'react'
import { CheckCircle2, Circle } from 'lucide-react'

import { Button } from '@/components/button'
import { Input, type InputProps } from '@/components/input'
import { cn } from '@shared/utils'

interface RevealableInputProps extends Omit<InputProps, 'type'> {
  id: string
  label?: string
  helpText?: string
  revealed?: boolean
  required?: boolean
  /** Shows configuration status indicator next to label */
  isConfigured?: boolean
}

export function RevealableInput({
  id,
  label,
  value,
  helpText,
  revealed = false,
  className,
  required,
  isConfigured,
  size,
  ...props
}: RevealableInputProps) {
  const [isRevealed, setIsRevealed] = React.useState(revealed)
  const helpTextId = helpText ? `${id}-help` : undefined
  const describedBy = helpTextId || undefined

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <div className="flex items-center justify-between">
          <label htmlFor={id} className="text-sm font-medium leading-none">
            {label}
            {required && (
              <span className="text-red-500 ml-0.5" aria-label="required">
                *
              </span>
            )}
          </label>
          {isConfigured !== undefined && (
            <span className="inline-flex items-center gap-1.5 text-xs">
              {isConfigured ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Configured</span>
                </>
              ) : (
                <>
                  <Circle className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">Not configured</span>
                </>
              )}
            </span>
          )}
        </div>
      )}
      <div className="relative">
        <Input
          id={id}
          type={isRevealed ? 'text' : 'password'}
          value={value}
          size={size}
          className="pr-16"
          autoComplete="off"
          aria-required={required}
          aria-describedby={describedBy}
          {...props}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsRevealed((prev) => !prev)}
          aria-pressed={isRevealed}
          aria-label={`${isRevealed ? 'Hide' : 'Show'} ${label ? label.toLowerCase() : 'value'}`}
          className="absolute right-1.5 top-1/2 h-7 -translate-y-1/2 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          {isRevealed ? 'Hide' : 'Show'}
        </Button>
      </div>
      {helpText && (
        <p id={helpTextId} className="text-xs text-muted-foreground">
          {helpText}
        </p>
      )}
    </div>
  )
}

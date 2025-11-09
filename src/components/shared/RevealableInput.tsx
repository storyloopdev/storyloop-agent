import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@shared/utils'

interface RevealableInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string
  label: string
  helpText?: string
  revealed?: boolean
  required?: boolean
}

export function RevealableInput({
  id,
  label,
  value,
  helpText,
  revealed = false,
  className,
  required,
  ...props
}: RevealableInputProps) {
  const [isRevealed, setIsRevealed] = React.useState(revealed)

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="text-sm text-neutral-500">
        {label}
        {required ? ' *' : ''}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={isRevealed ? 'text' : 'password'}
          value={value}
          className="pr-16"
          autoComplete="off"
          {...props}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsRevealed((prev) => !prev)}
          aria-pressed={isRevealed}
          className="absolute right-1.5 top-1/2 h-7 -translate-y-1/2 px-2 text-xs text-neutral-600 hover:text-neutral-900"
        >
          {isRevealed ? 'Hide' : 'Show'}
        </Button>
      </div>
      {helpText ? <p className="text-xs text-neutral-500">{helpText}</p> : null}
    </div>
  )
}

import * as React from 'react'

import { cn } from '@shared/utils'

interface FieldBlockProps {
  id: string
  label: string
  required?: boolean
  helpText?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export function FieldBlock({ id, label, required, helpText, children, className }: FieldBlockProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="text-sm text-neutral-500">
        {label}
        {required ? ' *' : ''}
      </label>
      {children}
      {helpText ? <p className="text-xs text-neutral-500">{helpText}</p> : null}
    </div>
  )
}

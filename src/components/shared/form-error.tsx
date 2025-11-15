import * as React from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '@shared/utils'

interface FormErrorProps {
  id?: string
  error?: string | null
  className?: string
}

export function FormError({ id, error, className }: FormErrorProps) {
  if (!error) return null

  return (
    <div
      id={id}
      role="alert"
      aria-live="polite"
      className={cn(
        'rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm',
        className
      )}
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <span className="text-red-800">{error}</span>
      </div>
    </div>
  )
}
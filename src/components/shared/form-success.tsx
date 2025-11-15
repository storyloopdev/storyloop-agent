import * as React from 'react'
import { CheckCircle } from 'lucide-react'
import { cn } from '@shared/utils'

interface FormSuccessProps {
  id?: string
  message?: string | null
  className?: string
}

export function FormSuccess({ id, message, className }: FormSuccessProps) {
  if (!message) return null

  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      className={cn(
        'rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm',
        className
      )}
    >
      <div className="flex items-start gap-2">
        <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" aria-hidden="true" />
        <span className="text-green-800">{message}</span>
      </div>
    </div>
  )
}
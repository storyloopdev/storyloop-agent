import * as React from 'react'

import { CardDescription, CardTitle } from '@/components/ui/card'
import { cn } from '@shared/utils'

interface FormSectionProps {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function FormSection({ title, description, children, className }: FormSectionProps) {
  return (
    <section className={cn('space-y-4', className)}>
      <div className="space-y-1.5">
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

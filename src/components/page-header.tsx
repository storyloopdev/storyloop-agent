import * as React from 'react'

import { cn } from '@shared/utils'
import { Heading } from './typography'
import { Text } from './typography'

export interface PageHeaderProps extends React.HTMLAttributes<HTMLElement> {
  /** The page or section title */
  title: string
  /** Optional description text below the title */
  description?: string
  /** Heading level: 'page' for h1, 'section' for h2 */
  level?: 'page' | 'section'
  /** Optional actions to render on the right side */
  actions?: React.ReactNode
}

const PageHeader = React.forwardRef<HTMLElement, PageHeaderProps>(
  ({ className, title, description, level = 'section', actions, ...props }, ref) => {
    return (
      <header
        ref={ref}
        data-slot="page-header"
        className={cn(
          'flex items-start justify-between gap-4',
          className
        )}
        {...props}
      >
        <div className="space-y-1">
          <Heading level={level}>{title}</Heading>
          {description && (
            <Text variant="secondary">{description}</Text>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
    )
  }
)
PageHeader.displayName = 'PageHeader'

export { PageHeader }

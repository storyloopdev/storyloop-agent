import * as React from 'react'
import Link from 'next/link'

import { cn } from '@shared/utils'

import { Button } from './button'

type EmptyStateAction = {
  label: string
  href?: string
  onClick?: () => void
  external?: boolean
  icon?: React.ReactNode
}

interface EmptyStateProps {
  title: string
  description: React.ReactNode
  icon?: React.ReactNode
  primaryAction?: EmptyStateAction
  secondaryAction?: EmptyStateAction
  className?: string
  children?: React.ReactNode
}

const renderAction = (action: EmptyStateAction | undefined, variant: React.ComponentProps<typeof Button>['variant']) => {
  if (!action) {
    return null
  }

  const { href, label, onClick, external, icon } = action

  if (href) {
    const Comp = external ? 'a' : Link
    const compProps = external
      ? { href, target: '_blank', rel: 'noreferrer noopener' }
      : { href }

    return (
      <Button key={label} variant={variant} asChild onClick={onClick}>
        <Comp {...compProps} className="inline-flex items-center gap-2">
          {icon}
          {label}
        </Comp>
      </Button>
    )
  }

  return (
    <Button key={label} variant={variant} onClick={onClick} type="button" className="inline-flex items-center gap-2">
      {icon}
      {label}
    </Button>
  )
}

export function EmptyState({
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
  className,
  children,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'mx-auto flex max-w-md flex-col items-center justify-center py-16 text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-4 text-muted-foreground">
          {React.isValidElement(icon)
            ? React.cloneElement(icon, {
                className: cn('h-12 w-12', (icon.props as { className?: string }).className)
              } as React.HTMLAttributes<HTMLElement>)
            : icon}
        </div>
      )}

      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <div className="text-sm text-muted-foreground [&_a]:font-medium [&_a]:text-brand [&_a]:underline-offset-4 [&_a]:hover:underline">
          {description}
        </div>
      </div>

      {(primaryAction || secondaryAction) && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {renderAction(primaryAction, 'default')}
          {renderAction(secondaryAction, 'outline')}
        </div>
      )}

      {children && <div className="mt-6 w-full text-left text-sm text-muted-foreground">{children}</div>}
    </div>
  )
}



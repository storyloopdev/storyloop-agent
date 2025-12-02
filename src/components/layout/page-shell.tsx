import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const pageShellVariants = cva('mx-auto w-full', {
  variants: {
    maxWidth: {
      default: 'max-w-7xl',
      narrow: 'max-w-3xl',
      settings: 'max-w-5xl', // 1024px - between narrow and default, for settings pages
      wide: 'max-w-[90rem]',
      full: 'max-w-none',
    },
    padding: {
      default: 'px-4 py-8 sm:px-6 lg:px-8',
      none: '',
      x: 'px-4 sm:px-6 lg:px-8',
      y: 'py-8',
    },
    background: {
      default: '',
      muted: 'bg-neutral-50',
      none: '',
    },
  },
  defaultVariants: {
    maxWidth: 'default',
    padding: 'default',
    background: 'default',
  },
})

export interface PageShellProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof pageShellVariants> {
  /** Render as a different element */
  as?: 'div' | 'main' | 'section' | 'article'
}

const PageShell = React.forwardRef<HTMLDivElement, PageShellProps>(
  (
    {
      className,
      maxWidth,
      padding,
      background,
      as: Component = 'div',
      children,
      ...props
    },
    ref
  ) => {
    return (
      <Component
        ref={ref}
        data-slot="page-shell"
        className={cn(pageShellVariants({ maxWidth, padding, background, className }))}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
PageShell.displayName = 'PageShell'

export { PageShell, pageShellVariants }

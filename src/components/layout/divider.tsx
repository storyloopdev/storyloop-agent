import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const dividerVariants = cva('shrink-0 bg-neutral-200', {
  variants: {
    orientation: {
      horizontal: 'h-px w-full',
      vertical: 'h-full w-px',
    },
    spacing: {
      none: '',
      sm: '',
      md: '',
      lg: '',
    },
  },
  compoundVariants: [
    { orientation: 'horizontal', spacing: 'sm', className: 'my-2' },
    { orientation: 'horizontal', spacing: 'md', className: 'my-4' },
    { orientation: 'horizontal', spacing: 'lg', className: 'my-6' },
    { orientation: 'vertical', spacing: 'sm', className: 'mx-2' },
    { orientation: 'vertical', spacing: 'md', className: 'mx-4' },
    { orientation: 'vertical', spacing: 'lg', className: 'mx-6' },
  ],
  defaultVariants: {
    orientation: 'horizontal',
    spacing: 'none',
  },
})

export interface DividerProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof dividerVariants> {
  /** Decorative dividers are hidden from screen readers */
  decorative?: boolean
}

const Divider = React.forwardRef<HTMLDivElement, DividerProps>(
  ({ className, orientation, spacing, decorative = true, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role={decorative ? 'none' : 'separator'}
        aria-orientation={decorative ? undefined : orientation ?? 'horizontal'}
        data-slot="divider"
        className={cn(dividerVariants({ orientation, spacing, className }))}
        {...props}
      />
    )
  }
)
Divider.displayName = 'Divider'

export { Divider, dividerVariants }

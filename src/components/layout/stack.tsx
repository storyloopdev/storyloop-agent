import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const stackVariants = cva('flex flex-col', {
  variants: {
    gap: {
      0: 'gap-0',
      1: 'gap-1',
      2: 'gap-2',
      3: 'gap-3',
      4: 'gap-4',
      6: 'gap-6',
      8: 'gap-8',
      10: 'gap-10',
      12: 'gap-12',
    },
    align: {
      start: 'items-start',
      center: 'items-center',
      end: 'items-end',
      stretch: 'items-stretch',
    },
    maxWidth: {
      none: '',
      compact: 'max-w-2xl mx-auto', // 672px - for focused content like review
      narrow: 'max-w-3xl mx-auto', // 768px - for form-based settings pages
      medium: 'max-w-5xl mx-auto', // 1024px
      large: 'max-w-6xl mx-auto', // 1152px - for data-heavy views like logs
      wide: 'max-w-7xl mx-auto', // 1280px
    },
  },
  defaultVariants: {
    gap: 4,
    align: 'stretch',
    maxWidth: 'none',
  },
})

export interface StackProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof stackVariants> {
  /** Merge props onto child element instead of wrapping */
  asChild?: boolean
}

const Stack = React.forwardRef<HTMLDivElement, StackProps>(
  ({ className, gap, align, maxWidth, asChild = false, children, ...props }, ref) => {
    const Component = asChild ? Slot : 'div'

    return (
      <Component
        ref={ref}
        data-slot="stack"
        className={cn(stackVariants({ gap, align, maxWidth, className }))}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
Stack.displayName = 'Stack'

export { Stack, stackVariants }

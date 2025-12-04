import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const textVariants = cva('', {
  variants: {
    variant: {
      body: 'text-base text-foreground',
      /** Small text with medium weight - used for labels, titles in lists */
      strong: 'text-sm font-medium text-foreground',
      secondary: 'text-sm text-muted-foreground',
      muted: 'text-sm text-muted-foreground',
      help: 'text-xs text-muted-foreground',
      /** Very small text for dense UI elements (10px) */
      micro: 'text-[10px] text-muted-foreground',
      error: 'text-sm text-destructive',
      success: 'text-sm text-green-600',
    },
    align: {
      left: 'text-left',
      center: 'text-center',
      right: 'text-right',
    },
  },
  defaultVariants: {
    variant: 'body',
  },
})

export interface TextProps
  extends React.HTMLAttributes<HTMLParagraphElement>,
    VariantProps<typeof textVariants> {
  /** Render as a span instead of a paragraph */
  as?: 'p' | 'span' | 'div'
}

const Text = React.forwardRef<HTMLParagraphElement, TextProps>(
  ({ className, variant, align, as: Component = 'p', children, ...props }, ref) => {
    return (
      <Component
        ref={ref}
        data-slot="text"
        className={cn(textVariants({ variant, align, className }))}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
Text.displayName = 'Text'

export { Text, textVariants }

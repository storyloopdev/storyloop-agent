import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const codeTextVariants = cva(
  'font-mono text-sm rounded px-1 py-0.5',
  {
    variants: {
      variant: {
        default: 'bg-neutral-100 text-neutral-800',
        muted: 'bg-neutral-50 text-neutral-600',
        error: 'bg-red-50 text-red-700',
        success: 'bg-green-50 text-green-700',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface CodeTextProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof codeTextVariants> {}

const CodeText = React.forwardRef<HTMLElement, CodeTextProps>(
  ({ className, variant, children, ...props }, ref) => {
    return (
      <code
        ref={ref}
        data-slot="code-text"
        className={cn(codeTextVariants({ variant, className }))}
        {...props}
      >
        {children}
      </code>
    )
  }
)
CodeText.displayName = 'CodeText'

export { CodeText, codeTextVariants }

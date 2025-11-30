import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const kbdVariants = cva(
  'pointer-events-none inline-flex select-none items-center rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground',
  {
    variants: {
      variant: {
        default: '',
        muted: 'opacity-50',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

interface KbdProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof kbdVariants> {}

const Kbd = React.forwardRef<HTMLElement, KbdProps>(
  ({ className, variant, ...props }, ref) => (
    <kbd
      ref={ref}
      className={cn(kbdVariants({ variant, className }))}
      {...props}
    />
  ),
)

Kbd.displayName = 'Kbd'

export { Kbd, kbdVariants }


import * as React from 'react'

import { cn } from '@shared/utils'

const Kbd = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
  ({ className, ...props }, ref) => (
    <kbd
      ref={ref}
      className={cn(
        'pointer-events-none inline-flex select-none items-center rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground',
        className,
      )}
      {...props}
    />
  ),
)

Kbd.displayName = 'Kbd'

export { Kbd }


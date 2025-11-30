import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { type LucideIcon } from 'lucide-react'

import { cn } from '@shared/utils'

const iconCircleVariants = cva(
  'inline-flex shrink-0 items-center justify-center rounded-full',
  {
    variants: {
      variant: {
        default: 'bg-muted text-muted-foreground',
        muted: 'bg-muted text-muted-foreground',
        success: 'bg-emerald-100 text-emerald-600',
        error: 'bg-red-100 text-red-600',
        warning: 'bg-amber-100 text-amber-600',
        info: 'bg-blue-100 text-blue-600',
      },
      size: {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
        xl: 'h-16 w-16',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
)

const iconSizeMap = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-8 w-8',
}

export interface IconCircleProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof iconCircleVariants> {
  /** Lucide icon component to render */
  icon: LucideIcon
}

const IconCircle = React.forwardRef<HTMLDivElement, IconCircleProps>(
  ({ className, variant, size = 'md', icon: Icon, ...props }, ref) => {
    return (
      <div
        ref={ref}
        data-slot="icon-circle"
        className={cn(iconCircleVariants({ variant, size, className }))}
        {...props}
      >
        <Icon className={iconSizeMap[size as keyof typeof iconSizeMap]} />
      </div>
    )
  }
)
IconCircle.displayName = 'IconCircle'

export { IconCircle, iconCircleVariants }

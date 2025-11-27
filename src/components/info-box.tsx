import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@shared/utils'

const infoBoxVariants = cva('rounded-xl border p-4 text-sm', {
  variants: {
    variant: {
      info: 'border-blue-200 bg-blue-50 text-blue-900',
      success: 'border-green-200 bg-green-50 text-green-900',
      warning: 'border-amber-200 bg-amber-50 text-amber-900',
      error: 'border-red-200 bg-red-50 text-red-900',
      muted: 'border-neutral-200 bg-neutral-50 text-neutral-700',
    },
  },
  defaultVariants: {
    variant: 'info',
  },
})

const variantIcons: Record<string, LucideIcon> = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  error: AlertCircle,
  muted: Info,
}

export interface InfoBoxProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof infoBoxVariants> {
  /** Optional title displayed above the content */
  title?: string
  /** Show the default icon for this variant */
  showIcon?: boolean
  /** Custom icon to display instead of the default */
  icon?: LucideIcon
}

const InfoBox = React.forwardRef<HTMLDivElement, InfoBoxProps>(
  (
    { className, variant = 'info', title, showIcon = false, icon, children, ...props },
    ref
  ) => {
    const Icon = icon ?? variantIcons[variant as string]
    const hasIcon = showIcon || icon

    return (
      <div
        ref={ref}
        data-slot="info-box"
        className={cn(infoBoxVariants({ variant, className }))}
        {...props}
      >
        {hasIcon ? (
          <div className="flex gap-3">
            <Icon className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {title && <p className="font-medium">{title}</p>}
              <div>{children}</div>
            </div>
          </div>
        ) : (
          <>
            {title && <p className="font-medium mb-1">{title}</p>}
            <div>{children}</div>
          </>
        )}
      </div>
    )
  }
)
InfoBox.displayName = 'InfoBox'

export { InfoBox, infoBoxVariants }

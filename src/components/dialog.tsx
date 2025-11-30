import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X, CheckCircle, AlertTriangle, AlertCircle, Info, type LucideIcon } from 'lucide-react'

import { cn } from '@shared/utils'
import { IconCircle, type iconCircleVariants } from './icon-circle'
import type { VariantProps } from 'class-variance-authority'

type IconCircleVariant = NonNullable<VariantProps<typeof iconCircleVariants>['variant']>

const Dialog = DialogPrimitive.Root

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-neutral-200 bg-white p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg',
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-brand-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-muted data-[state=open]:text-muted-foreground">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName

type DialogHeaderVariant = 'default' | 'success' | 'warning' | 'error' | 'info'

interface DialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Semantic variant that determines icon and color */
  variant?: DialogHeaderVariant
  /** Custom icon to override the default variant icon */
  icon?: LucideIcon
}

const variantConfig: Record<DialogHeaderVariant, { icon: LucideIcon | null; iconVariant: IconCircleVariant | null }> = {
  default: { icon: null, iconVariant: null },
  success: { icon: CheckCircle, iconVariant: 'success' },
  warning: { icon: AlertTriangle, iconVariant: 'warning' },
  error: { icon: AlertCircle, iconVariant: 'error' },
  info: { icon: Info, iconVariant: 'info' },
}

const DialogHeader = ({
  className,
  variant = 'default',
  icon,
  children,
  ...props
}: DialogHeaderProps) => {
  const config = variantConfig[variant]
  const IconComponent = icon ?? config.icon

  // If no variant/icon specified, render as before (backward compatible)
  if (!IconComponent) {
    return (
      <div
        className={cn(
          'flex flex-col space-y-1.5 text-center sm:text-left',
          className
        )}
        {...props}
      >
        {children}
      </div>
    )
  }

  // With variant: render IconCircle + content in horizontal layout
  return (
    <div
      className={cn('flex items-start gap-4 text-left', className)}
      {...props}
    >
      <IconCircle icon={IconComponent} variant={config.iconVariant ?? 'info'} size="lg" />
      <div className="flex flex-col space-y-1.5 flex-1">
        {children}
      </div>
    </div>
  )
}
DialogHeader.displayName = 'DialogHeader'

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2',
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = 'DialogFooter'

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      'text-lg font-semibold leading-none tracking-tight',
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-sm text-muted-foreground', className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}

export type { DialogHeaderVariant, DialogHeaderProps }

import { cn } from '@shared/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const statusBadgeVariants = cva(
  'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
  {
    variants: {
      status: {
        active: 'bg-green-100 text-green-700',
        online: 'bg-green-100 text-green-700',
        success: 'bg-green-100 text-green-700',
        pending: 'bg-yellow-100 text-yellow-700',
        warning: 'bg-yellow-100 text-yellow-700',
        failed: 'bg-red-100 text-red-700',
        error: 'bg-red-100 text-red-700',
        offline: 'bg-red-100 text-red-700',
        disabled: 'bg-neutral-100 text-neutral-600',
        inactive: 'bg-neutral-100 text-neutral-600',
        expired: 'bg-neutral-100 text-neutral-600',
      },
    },
    defaultVariants: {
      status: 'inactive',
    },
  }
)

type StatusType = NonNullable<VariantProps<typeof statusBadgeVariants>['status']>

interface StatusBadgeProps {
  status: StatusType
  label?: string
  className?: string
}

const defaultLabels: Record<StatusType, string> = {
  active: 'Active',
  online: 'Online',
  success: 'Success',
  pending: 'Pending',
  warning: 'Warning',
  failed: 'Failed',
  error: 'Error',
  offline: 'Offline',
  disabled: 'Disabled',
  inactive: 'Inactive',
  expired: 'Expired',
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  return (
    <span className={cn(statusBadgeVariants({ status }), className)}>
      {label ?? defaultLabels[status]}
    </span>
  )
}

import { cn } from '@shared/utils'
import type { LucideIcon } from 'lucide-react'

interface MetadataItem {
  icon: LucideIcon
  label?: string
  value: React.ReactNode
}

interface MetadataListProps {
  items: MetadataItem[]
  className?: string
  itemClassName?: string
}

export function MetadataList({ items, className, itemClassName }: MetadataListProps) {
  return (
    <div className={cn('space-y-3', className)}>
      {items.map((item, index) => (
        <div
          key={index}
          className={cn('flex items-center gap-3', itemClassName)}
        >
          <item.icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <span className="text-sm">{item.value}</span>
        </div>
      ))}
    </div>
  )
}

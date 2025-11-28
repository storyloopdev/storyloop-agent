import { cn } from '@shared/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const sidebarLayoutVariants = cva('flex-1', {
  variants: {
    background: {
      default: 'bg-background',
      muted: 'bg-neutral-50',
      none: '',
    },
  },
  defaultVariants: {
    background: 'muted',
  },
})

const sidebarVariants = cva('w-full shrink-0', {
  variants: {
    width: {
      sm: 'lg:w-48',
      md: 'lg:w-60',
      lg: 'lg:w-72',
    },
  },
  defaultVariants: {
    width: 'md',
  },
})

interface SidebarLayoutProps extends VariantProps<typeof sidebarLayoutVariants> {
  /** Content for the sidebar */
  sidebar: React.ReactNode
  /** Main content area */
  children: React.ReactNode
  /** Width of the sidebar on large screens */
  sidebarWidth?: 'sm' | 'md' | 'lg'
  /** Whether the sidebar should be sticky */
  sticky?: boolean
  className?: string
}

export function SidebarLayout({
  sidebar,
  children,
  sidebarWidth = 'md',
  sticky = true,
  background,
  className,
}: SidebarLayoutProps) {
  return (
    <div
      data-slot="sidebar-layout"
      className={cn(sidebarLayoutVariants({ background }), className)}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex w-full flex-col gap-8 py-8 lg:flex-row">
          <aside className={cn(sidebarVariants({ width: sidebarWidth }))}>
            <div
              className={cn(
                'lg:border-r lg:border-neutral-200 lg:pr-6',
                sticky && 'lg:sticky lg:top-24'
              )}
            >
              {sidebar}
            </div>
          </aside>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  )
}

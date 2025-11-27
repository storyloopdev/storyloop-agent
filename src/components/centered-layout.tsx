import { cn } from '@shared/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const centeredLayoutVariants = cva(
  'min-h-screen flex items-center justify-center p-4',
  {
    variants: {
      maxWidth: {
        sm: '[&>*]:max-w-sm',
        md: '[&>*]:max-w-md',
        lg: '[&>*]:max-w-lg',
        xl: '[&>*]:max-w-xl',
      },
      background: {
        default: 'bg-background',
        muted: 'bg-neutral-100',
        none: '',
      },
    },
    defaultVariants: {
      maxWidth: 'md',
      background: 'default',
    },
  }
)

interface CenteredLayoutProps extends VariantProps<typeof centeredLayoutVariants> {
  children: React.ReactNode
  className?: string
}

export function CenteredLayout({
  children,
  maxWidth,
  background,
  className,
}: CenteredLayoutProps) {
  return (
    <div className={cn(centeredLayoutVariants({ maxWidth, background }), className)}>
      <div className="w-full">{children}</div>
    </div>
  )
}

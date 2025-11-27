import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'

const headingVariants = cva('font-semibold tracking-tight text-neutral-900', {
  variants: {
    level: {
      page: 'text-2xl',
      section: 'text-xl',
      card: 'text-base',
      subsection: 'text-sm',
    },
  },
  defaultVariants: {
    level: 'section',
  },
})

type HeadingLevel = 'page' | 'section' | 'card' | 'subsection'

const levelToElement: Record<HeadingLevel, 'h1' | 'h2' | 'h3' | 'h4'> = {
  page: 'h1',
  section: 'h2',
  card: 'h3',
  subsection: 'h4',
}

export interface HeadingProps
  extends React.HTMLAttributes<HTMLHeadingElement>,
    VariantProps<typeof headingVariants> {
  /** Override the default HTML element for this heading level */
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
}

const Heading = React.forwardRef<HTMLHeadingElement, HeadingProps>(
  ({ className, level = 'section', as, children, ...props }, ref) => {
    const Component = as ?? levelToElement[level as HeadingLevel]

    return (
      <Component
        ref={ref}
        data-slot="heading"
        className={cn(headingVariants({ level, className }))}
        {...props}
      >
        {children}
      </Component>
    )
  }
)
Heading.displayName = 'Heading'

export { Heading, headingVariants }

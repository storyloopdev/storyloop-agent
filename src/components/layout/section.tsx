import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@shared/utils'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'
import { Stack } from './stack'
import { Inline } from './inline'

const sectionVariants = cva('', {
  variants: {
    spacing: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    spacing: 'default',
  },
})

export interface SectionProps
  extends React.HTMLAttributes<HTMLElement>,
    VariantProps<typeof sectionVariants> {
  /** Section title */
  title?: string
  /** Section description */
  description?: string
  /** Header actions (buttons, links, etc.) */
  actions?: React.ReactNode
  /** Gap between header and content */
  gap?: 2 | 4 | 6 | 8
}

const Section = React.forwardRef<HTMLElement, SectionProps>(
  (
    {
      className,
      spacing,
      title,
      description,
      actions,
      gap = 4,
      children,
      ...props
    },
    ref
  ) => {
    const hasHeader = title || description || actions

    return (
      <section
        ref={ref}
        data-slot="section"
        className={cn(sectionVariants({ spacing, className }))}
        {...props}
      >
        <Stack gap={gap}>
          {hasHeader && (
            <Inline align="start" justify="between" gap={4}>
              <Stack gap={1}>
                {title && <Heading level="section">{title}</Heading>}
                {description && <Text variant="muted">{description}</Text>}
              </Stack>
              {actions && <div className="shrink-0">{actions}</div>}
            </Inline>
          )}
          {children}
        </Stack>
      </section>
    )
  }
)
Section.displayName = 'Section'

export { Section, sectionVariants }

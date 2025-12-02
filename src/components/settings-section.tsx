import { cn } from '@shared/utils'

interface SettingsSectionProps {
  id: string
  title: string
  description?: string
  children: React.ReactNode
  /** Omit the bottom border (useful for last section) */
  noBorder?: boolean
}

/**
 * A borderless section component for settings pages.
 * Uses subtle dividers instead of heavy card borders, following Linear's design approach.
 */
export function SettingsSection({
  id,
  title,
  description,
  children,
  noBorder,
}: SettingsSectionProps) {
  return (
    <section
      id={id}
      className={cn(
        'scroll-mt-20 py-6',
        !noBorder && 'border-b border-border/40'
      )}
    >
      <div className="mb-4">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

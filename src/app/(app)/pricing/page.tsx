import type { Metadata } from 'next'
import { PageShell } from '@/components/layout'
import { PageHeader } from '@/components/page-header'

export const metadata: Metadata = {
  title: 'Pricing - Storyloop',
  description: 'Pricing plans for Storyloop - Azure DevOps backlog validation tool',
}

export default function PricingPage() {
  return (
    <PageShell maxWidth="narrow">
      <PageHeader
        title="Pricing"
        description="Simple, transparent pricing for teams of all sizes."
      />

      <div className="mt-12 rounded-lg border bg-muted/30 p-8 text-center">
        <p className="text-lg text-muted-foreground">
          Pricing plans coming soon.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Storyloop is currently in early access. Contact us for more information.
        </p>
        <a
          href="mailto:support@storyloop.dev"
          className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
        >
          Get in touch
        </a>
      </div>
    </PageShell>
  )
}

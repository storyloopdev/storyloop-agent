import Link from 'next/link'
import { Button } from '@/components/button'
import { Check, Shield } from 'lucide-react'

const features = [
  'Unlimited team members',
  'Unlimited work items',
  'AI-powered suggestions',
  'Analytics dashboard',
  'Leaderboards & achievements',
  'Azure DevOps integration',
  'Data fetched on-demand, not stored',
  'Self-hosted agent',
]

export function PricingSection() {
  return (
    <section id="pricing" className="scroll-mt-20 border-t border-border/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Simple pricing
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            One plan. Everything included.
          </p>
        </div>

        {/* Pricing card */}
        <div className="mx-auto mt-16 max-w-md">
          <div className="relative overflow-hidden rounded-2xl border border-brand/50 bg-card shadow-xl shadow-brand/5">
            {/* Glow effect */}
            <div
              className="pointer-events-none absolute inset-0 opacity-50"
              style={{
                background:
                  'radial-gradient(ellipse at top, oklch(0.48 0.24 265 / 0.1), transparent 50%)',
              }}
            />

            <div className="relative p-8">
              {/* Plan name */}
              <div className="text-center">
                <h3 className="text-lg font-semibold text-foreground">Team</h3>
                <div className="mt-4 flex items-baseline justify-center gap-1">
                  <span className="text-5xl font-bold tracking-tight text-foreground">
                    $49
                  </span>
                  <span className="text-muted-foreground">/month</span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  per workspace
                </p>
              </div>

              {/* Features */}
              <ul className="mt-8 space-y-4">
                {features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <div className="flex size-5 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <Check className="size-3" />
                    </div>
                    <span className="text-foreground">{feature}</span>
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <div className="mt-8">
                <Button asChild size="xl" className="w-full">
                  <Link href="/login">Start 7-Day Free Trial</Link>
                </Button>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  No credit card required
                </p>
              </div>
            </div>
          </div>

          {/* Security callout */}
          <div className="mt-8 flex items-start gap-3 rounded-lg border border-border/50 bg-muted/30 p-4">
            <Shield className="mt-0.5 size-5 shrink-0 text-brand" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Your data stays yours</p>
              <p className="mt-1">
                We fetch work items on-demand and don&apos;t store your backlog data.
                Run the agent on your own infrastructure.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

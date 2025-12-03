import Link from 'next/link'
import { Button } from '@/components/button'

export function CTASection() {
  return (
    <section className="border-t border-border/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="relative overflow-hidden rounded-2xl bg-card">
          {/* Background gradient */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 100% 100% at 50% 100%, oklch(0.48 0.24 265 / 0.1), transparent)',
            }}
          />

          {/* Content */}
          <div className="relative px-6 py-16 text-center sm:px-12 sm:py-20">
            <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Ready to level up
              <br />
              <span className="text-brand">your team?</span>
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
              Start tracking quality today. Your team will thank you.
            </p>
            <div className="mt-10">
              <Button asChild size="xl">
                <Link href="/login">Start Your Free Trial</Link>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              7-day free trial. No credit card required.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

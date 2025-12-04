import Link from 'next/link'
import { Button } from '@/components/button'

export function HeroSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Gradient overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% -20%, oklch(0.48 0.24 265 / 0.15), transparent)',
        }}
      />

      {/* Content */}
      <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32 lg:py-40">
        <div className="mx-auto max-w-3xl text-center">
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/50 bg-muted/50 px-4 py-1.5 text-sm text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-brand" />
            Includes AI suggestions
          </div>

          {/* Headline */}
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Turn good teams
            <br />
            <span className="text-brand">into great ones.</span>
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl">
            Great products start with great requirements. Storyloop builds your
            team&apos;s shared definition of quality through micro-reviews. Track
            progress. Spot patterns. Level up together.
          </p>

          {/* CTAs */}
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button asChild size="xl">
              <Link href="/login">Start Free Trial</Link>
            </Button>
            <Button asChild variant="outline" size="xl">
              <a href="#how-it-works">See How It Works</a>
            </Button>
          </div>

          {/* Social proof placeholder */}
          <p className="mt-8 text-sm text-muted-foreground">
            7-day free trial. No credit card required.
          </p>
        </div>
      </div>
    </section>
  )
}

import { Link2, Vote, Sparkles } from 'lucide-react'
import { InteractiveDemo } from './interactive-demo'

const steps = [
  {
    number: '1',
    icon: Link2,
    title: 'Connect',
    description: 'Link your Azure DevOps project in 2 minutes',
  },
  {
    number: '2',
    icon: Vote,
    title: 'Review',
    description: 'Team votes yes/no on fields (30 sec each)',
  },
  {
    number: '3',
    icon: Sparkles,
    title: 'Improve',
    description: 'AI rewrites rejected items, team validates',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-border/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            How it works
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Three steps to a cleaner backlog
          </p>
        </div>

        {/* Steps */}
        <div className="mt-16 grid gap-8 sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.number} className="text-center">
              <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-brand/10 text-brand">
                <step.icon className="size-6" />
              </div>
              <div className="mb-2 text-sm font-medium text-brand">
                Step {step.number}
              </div>
              <h3 className="text-xl font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="mt-2 text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>

        {/* Interactive Demo */}
        <div className="mt-20">
          <div className="mb-8 text-center">
            <p className="text-sm font-medium uppercase tracking-wider text-muted-foreground">
              Try it yourself
            </p>
          </div>
          <InteractiveDemo />
        </div>
      </div>
    </section>
  )
}

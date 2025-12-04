import {
  Layers,
  Sparkles,
  Users,
  Trophy,
  BarChart3,
} from 'lucide-react'

const features = [
  {
    icon: Layers,
    title: 'Micro-validation',
    description: 'One field at a time. Zero cognitive overload.',
  },
  {
    icon: Sparkles,
    title: 'AI Refinement',
    description: 'Rejected items get automatic improvement suggestions.',
  },
  {
    icon: Users,
    title: 'Team Consensus',
    description: 'AI suggestions require approval before applying.',
  },
  {
    icon: Trophy,
    title: 'Gamification',
    description: 'Points, streaks, leaderboards. Make quality fun.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    description: 'Track acceptance rates and quality trends.',
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-20 border-t border-border/40 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Everything you need
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Built for teams who care about quality
          </p>
        </div>

        {/* Feature grid */}
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group rounded-xl border border-border/50 bg-card p-6 transition-all hover:border-brand/50 hover:shadow-lg hover:shadow-brand/5"
            >
              <div className="mb-4 inline-flex rounded-lg bg-brand/10 p-3 text-brand transition-colors group-hover:bg-brand group-hover:text-brand-foreground">
                <feature.icon className="size-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-muted-foreground">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

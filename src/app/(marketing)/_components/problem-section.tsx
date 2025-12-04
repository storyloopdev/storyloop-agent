import { AlertTriangle, FileQuestion, HelpCircle } from 'lucide-react'

const problems = [
  {
    icon: AlertTriangle,
    title: 'Cryptic titles',
    example: '"As a user, do the thing"',
    description: 'Titles that made sense once, but now confuse everyone.',
  },
  {
    icon: FileQuestion,
    title: 'Vague descriptions',
    example: '"Same as last time but different"',
    description: 'Missing context that leads to endless clarification.',
  },
  {
    icon: HelpCircle,
    title: 'Missing acceptance criteria',
    example: '"Will know it when I see it"',
    description: 'No clear definition of done means rework.',
  },
]

export function ProblemSection() {
  return (
    <section className="border-t border-border/40 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Your backlog is drifting.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            You just don&apos;t know it yet.
          </p>
        </div>

        {/* Problem cards */}
        <div className="mt-16 grid gap-8 sm:grid-cols-3">
          {problems.map((problem) => (
            <div
              key={problem.title}
              className="group relative rounded-xl border border-border/50 bg-card p-6 transition-colors hover:border-border"
            >
              <div className="mb-4 inline-flex rounded-lg bg-destructive/10 p-3 text-destructive">
                <problem.icon className="size-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                {problem.title}
              </h3>
              <p className="mt-2 font-mono text-sm text-muted-foreground">
                {problem.example}
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                {problem.description}
              </p>
            </div>
          ))}
        </div>

        {/* Punchline */}
        <p className="mt-12 text-center text-muted-foreground">
          Every unclear item costs you{' '}
          <span className="font-semibold text-foreground">
            2-3 sprint planning clarifications
          </span>
          .
        </p>
      </div>
    </section>
  )
}

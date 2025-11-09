export default function JobsLoading() {
  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-5xl space-y-8 px-6 py-8 animate-pulse">
        {/* Header skeleton */}
        <header className="space-y-1">
          <div className="h-7 w-64 rounded bg-neutral-300" />
          <div className="h-5 w-96 rounded bg-neutral-200" />
        </header>

        {/* KPI Cards skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-lg border border-neutral-200 bg-white p-6">
              <div className="mb-2 h-4 w-24 rounded bg-neutral-200" />
              <div className="h-8 w-16 rounded bg-neutral-300" />
            </div>
          ))}
        </div>

        {/* Content cards skeleton */}
        <div className="space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <div className="mb-4 h-6 w-48 rounded bg-neutral-300" />
            <div className="space-y-3">
              <div className="h-4 w-full rounded bg-neutral-200" />
              <div className="h-4 w-3/4 rounded bg-neutral-200" />
              <div className="h-4 w-1/2 rounded bg-neutral-200" />
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <div className="mb-4 h-6 w-48 rounded bg-neutral-300" />
            <div className="space-y-3">
              <div className="h-4 w-full rounded bg-neutral-200" />
              <div className="h-4 w-3/4 rounded bg-neutral-200" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

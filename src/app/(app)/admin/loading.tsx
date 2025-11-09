export default function SettingsLoading() {
  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-5xl space-y-8 px-6 py-8 animate-pulse">
        {/* Header skeleton */}
        <header className="space-y-1">
          <div className="h-7 w-48 rounded bg-neutral-300" />
          <div className="h-5 w-80 rounded bg-neutral-200" />
        </header>

        {/* Content cards skeleton */}
        <div className="space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <div className="mb-4 h-6 w-40 rounded bg-neutral-300" />
            <div className="space-y-3">
              <div className="h-4 w-full rounded bg-neutral-200" />
              <div className="h-4 w-3/4 rounded bg-neutral-200" />
              <div className="h-4 w-1/2 rounded bg-neutral-200" />
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <div className="mb-4 h-6 w-40 rounded bg-neutral-300" />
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

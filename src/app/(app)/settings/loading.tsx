export default function SettingsLoading() {
  return (
    <section>
      <div className="mx-auto w-full max-w-6xl space-y-8 px-6 py-8 lg:px-8">
        {/* Header skeleton */}
        <header className="space-y-1 animate-pulse">
          <div className="h-7 w-48 rounded bg-neutral-200" />
          <div className="h-5 w-96 rounded bg-neutral-200" />
        </header>

        <div className="space-y-8">
          {/* Card skeleton */}
          <div className="rounded-lg border border-neutral-200 bg-white p-6 animate-pulse">
            <div className="space-y-6">
              <div className="h-6 w-64 rounded bg-neutral-200" />
              <div className="space-y-4">
                <div className="h-5 w-32 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded-md bg-neutral-200" />
                <div className="h-5 w-32 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded-md bg-neutral-200" />
                <div className="h-5 w-40 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded-md bg-neutral-200" />
              </div>
            </div>
          </div>

          {/* Second card skeleton */}
          <div className="rounded-lg border border-neutral-200 bg-white p-6 animate-pulse">
            <div className="space-y-6">
              <div className="h-6 w-56 rounded bg-neutral-200" />
              <div className="space-y-4">
                <div className="h-5 w-40 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded-md bg-neutral-200" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

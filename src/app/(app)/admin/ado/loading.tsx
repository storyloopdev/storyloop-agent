export default function ADOLoading() {
  return (
    <section className="bg-neutral-50">
      <div className="mx-auto max-w-5xl space-y-8 px-6 py-8 animate-pulse">
        {/* Header skeleton */}
        <header className="space-y-1">
          <div className="h-7 w-48 rounded bg-neutral-300" />
          <div className="h-5 w-96 rounded bg-neutral-200" />
        </header>

        {/* Info banner skeleton */}
        <div className="h-16 w-full rounded-xl bg-blue-100" />

        {/* Form cards skeleton */}
        <div className="space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-6">
            <div className="mb-4 h-6 w-40 rounded bg-neutral-300" />
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded bg-neutral-100" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded bg-neutral-100" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-neutral-200" />
                <div className="h-10 w-full rounded bg-neutral-100" />
              </div>
            </div>
            <div className="mt-6 h-10 w-32 rounded bg-neutral-300" />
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

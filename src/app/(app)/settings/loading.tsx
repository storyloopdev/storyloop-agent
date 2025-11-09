export default function SettingsLoading() {
  return (
    <div className="min-h-screen bg-zinc-100">
      <div className="max-w-4xl mx-auto p-8 animate-pulse">
        {/* Header skeleton */}
        <div className="mb-8">
          <div className="h-9 w-32 rounded bg-zinc-300 dark:bg-zinc-700 mb-2" />
          <div className="h-5 w-64 rounded bg-zinc-200 dark:bg-zinc-600" />
        </div>

        <div className="space-y-6">
          {/* Azure DevOps Configuration skeleton */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="h-7 w-56 rounded bg-zinc-300 dark:bg-zinc-700 mb-4" />
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-4">
                <div className="h-5 w-24 rounded bg-zinc-200 dark:bg-zinc-600" />
                <div className="col-span-2 h-5 w-40 rounded bg-zinc-200 dark:bg-zinc-600" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="h-5 w-20 rounded bg-zinc-200 dark:bg-zinc-600" />
                <div className="col-span-2 h-5 w-32 rounded bg-zinc-200 dark:bg-zinc-600" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="h-5 w-16 rounded bg-zinc-200 dark:bg-zinc-600" />
                <div className="col-span-2 h-5 w-28 rounded bg-zinc-200 dark:bg-zinc-600" />
              </div>
            </div>
          </div>

          {/* Sync Configuration skeleton */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="h-7 w-48 rounded bg-zinc-300 dark:bg-zinc-700 mb-4" />
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-4">
                <div className="h-5 w-20 rounded bg-zinc-200 dark:bg-zinc-600" />
                <div className="col-span-2 h-5 w-48 rounded bg-zinc-200 dark:bg-zinc-600" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="h-5 w-24 rounded bg-zinc-200 dark:bg-zinc-600" />
                <div className="col-span-2 h-5 w-16 rounded bg-zinc-200 dark:bg-zinc-600" />
              </div>
            </div>
            <div className="mt-6">
              <div className="h-10 w-full rounded-md bg-zinc-300 dark:bg-zinc-700" />
            </div>
          </div>

          {/* Quick Actions skeleton */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="h-7 w-32 rounded bg-zinc-300 dark:bg-zinc-700 mb-4" />
            <div className="h-10 w-full rounded-md bg-zinc-300 dark:bg-zinc-700" />
          </div>
        </div>
      </div>
    </div>
  )
}

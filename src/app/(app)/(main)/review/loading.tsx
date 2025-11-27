export default function ReviewLoading() {
  return (
    <div className="flex w-full flex-1 justify-center">
      <div className="w-full max-w-2xl animate-pulse rounded-lg border border-neutral-200 bg-white p-8">
        <div className="space-y-6">
          <div className="h-6 w-24 rounded-full bg-neutral-200 dark:bg-neutral-700" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="h-4 w-full rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="h-4 w-5/6 rounded bg-neutral-200 dark:bg-neutral-700" />
          </div>
          <div className="flex justify-center gap-4 pt-4">
            <div className="h-12 w-32 rounded-full bg-neutral-200 dark:bg-neutral-700" />
            <div className="h-12 w-32 rounded-full bg-neutral-200 dark:bg-neutral-700" />
          </div>
        </div>
      </div>
    </div>
  )
}


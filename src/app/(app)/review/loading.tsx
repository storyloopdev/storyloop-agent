export default function ReviewLoading() {
  return (
    <div className="mx-auto w-full max-w-4xl animate-pulse space-y-6 rounded-2xl border border-border/50 bg-white/70 p-8 shadow-sm dark:bg-zinc-900/70">
      <div className="h-6 w-24 rounded-full bg-zinc-200 dark:bg-zinc-700" />
      <div className="space-y-4">
        <div className="h-8 w-3/4 rounded bg-zinc-200 dark:bg-zinc-700" />
        <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-700" />
        <div className="h-4 w-5/6 rounded bg-zinc-200 dark:bg-zinc-700" />
      </div>
      <div className="flex justify-center gap-4 pt-4">
        <div className="h-12 w-32 rounded-full bg-zinc-200 dark:bg-zinc-700" />
        <div className="h-12 w-32 rounded-full bg-zinc-200 dark:bg-zinc-700" />
      </div>
    </div>
  )
}


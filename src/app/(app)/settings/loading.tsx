import { Stack } from '@/components/layout'

export default function SettingsLoading() {
  return (
    <Stack gap={6} maxWidth="narrow">
      {/* Header skeleton */}
      <header className="space-y-1 animate-pulse">
        <div className="h-7 w-48 rounded bg-neutral-200" />
        <div className="h-5 w-80 max-w-full rounded bg-neutral-200" />
      </header>

      {/* Card skeleton */}
      <div className="rounded-lg border border-border/50 bg-card px-5 animate-pulse">
        {/* Row 1 - side-by-side layout */}
        <div className="flex items-start justify-between gap-8 py-4 border-b border-border/40">
          <div className="flex-1 min-w-0 space-y-1">
            <div className="h-5 w-32 rounded bg-neutral-200" />
            <div className="h-4 w-48 rounded bg-neutral-200" />
          </div>
          <div className="flex-shrink-0 w-[280px]">
            <div className="h-10 w-full rounded-md bg-neutral-200" />
          </div>
        </div>

        {/* Row 2 - side-by-side layout */}
        <div className="flex items-start justify-between gap-8 py-4 border-b border-border/40">
          <div className="flex-1 min-w-0">
            <div className="h-5 w-24 rounded bg-neutral-200" />
          </div>
          <div className="flex-shrink-0 w-[280px]">
            <div className="h-10 w-full rounded-md bg-neutral-200" />
          </div>
        </div>

        {/* Row 3 - side-by-side layout */}
        <div className="flex items-start justify-between gap-8 py-4">
          <div className="flex-1 min-w-0 space-y-1">
            <div className="h-5 w-36 rounded bg-neutral-200" />
            <div className="h-4 w-52 rounded bg-neutral-200" />
          </div>
          <div className="flex-shrink-0 w-[280px]">
            <div className="h-10 w-full rounded-md bg-neutral-200" />
          </div>
        </div>
      </div>
    </Stack>
  )
}

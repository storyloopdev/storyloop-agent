export const dynamic = 'force-dynamic'

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100">
      <div className="rounded-lg bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-zinc-900">Page not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          The page you're looking for doesn't exist.
        </p>
        <a
          href="/review"
          className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Go back to Review
        </a>
      </div>
    </div>
  )
}

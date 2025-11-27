export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Note: Authentication redirects are handled by proxy.ts
  // This layout only provides the visual container for auth pages

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100">
      {children}
    </div>
  )
}

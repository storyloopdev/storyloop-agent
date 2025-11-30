import { SiteFooter } from '@/components/site-footer'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Note: Authentication redirects are handled by proxy.ts
  // This layout only provides the visual container for auth pages

  return (
    <div className="flex min-h-screen flex-col bg-neutral-100">
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <SiteFooter />
    </div>
  )
}

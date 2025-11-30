import { PageShell } from '@/components/layout'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <PageShell as="main" className="flex flex-1 flex-col">
        {children}
      </PageShell>
    </div>
  )
}

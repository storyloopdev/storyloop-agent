import { PageShell } from '@/components/layout'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <PageShell as="main" className="flex flex-1 flex-col">
        {children}
      </PageShell>
    </div>
  )
}

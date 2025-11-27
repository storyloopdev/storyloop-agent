import { PageShell } from '@/components/layout'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex-1 bg-neutral-50">
      <PageShell as="main">
        {children}
      </PageShell>
    </div>
  )
}

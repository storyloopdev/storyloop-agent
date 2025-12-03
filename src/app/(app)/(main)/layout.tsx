import { PageShell } from '@/components/layout'
import { SiteFooter } from '@/components/site-footer'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col">
      <PageShell as="main" className="flex flex-1 flex-col">
        {children}
      </PageShell>
      <SiteFooter />
    </div>
  )
}

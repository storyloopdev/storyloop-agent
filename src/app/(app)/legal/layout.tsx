import { PageShell } from '@/components/layout'

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <PageShell maxWidth="narrow">
      {children}
    </PageShell>
  )
}

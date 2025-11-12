import { requireAuth } from '@/lib/auth/guards'
import { TopBar } from '@/components/top-bar'

export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requireAuth()

  return (
    <>
      <TopBar />
      {children}
    </>
  )
}

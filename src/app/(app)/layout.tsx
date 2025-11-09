import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth/config'
import { TopBar } from '@/components/top-bar'

export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()

  if (!session?.user) {
    redirect('/login')
  }

  return (
    <>
      <TopBar />
      {children}
    </>
  )
}

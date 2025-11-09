import { redirect } from 'next/navigation'
import { SideNav } from '@/components/layout/SideNav'
import { auth } from '@/lib/auth/config'

const adminNav = [
  { href: '/admin/ado', label: 'Azure DevOps' },
  { href: '/admin/jobs', label: 'Background Jobs' },
]

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Check admin role - NextAuth middleware handles authentication
  const session = await auth()

  if (!session?.user || session.user.role !== 'ADMIN') {
    redirect('/review')
  }

  const navItems = adminNav

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-8 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="lg:sticky lg:top-24 lg:border-r lg:border-neutral-200 lg:pr-8">
            <SideNav items={navItems} />
          </div>
        </aside>
        <main className="flex-1 lg:pl-8">{children}</main>
      </div>
    </div>
  )
}

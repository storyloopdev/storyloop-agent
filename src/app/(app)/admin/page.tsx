import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function AdminPage() {
  // Middleware ensures only admins reach this page
  // Redirect to first admin section
  redirect('/admin/ado')
}

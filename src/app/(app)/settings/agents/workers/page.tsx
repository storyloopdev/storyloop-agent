import { redirect } from 'next/navigation'

// Redirect old route to new location
export default function WorkersPage() {
  redirect('/settings/workers/configuration')
}

import { redirect } from 'next/navigation'

// Redirect old route to new location
export default function ExclusionsPage() {
  redirect('/settings/workers/exclusions')
}

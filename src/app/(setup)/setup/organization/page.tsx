import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/**
 * Legacy /setup/organization route - redirect to new unified onboarding
 */
export default async function OrganizationSetupPage() {
  redirect('/onboarding')
}

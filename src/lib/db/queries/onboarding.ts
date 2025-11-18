/**
 * Onboarding Queries
 *
 * Database queries for workspace onboarding flow tracking
 */

import { createSupabaseAdminClient } from '@/lib/supabase/server'

/**
 * Get current onboarding step for a workspace
 */
export async function getCurrentOnboardingStep(workspaceId: string): Promise<string | null> {
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('workspaces')
    .select('current_onboarding_step')
    .eq('id', workspaceId)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(`Failed to get current onboarding step: ${error.message}`)
  }

  if (!data) return null

  const workspace = data as unknown as { current_onboarding_step: string | null }
  return workspace.current_onboarding_step
}

/**
 * Set current onboarding step for a workspace
 */
export async function setCurrentOnboardingStep(
  workspaceId: string,
  stepId: string | null
): Promise<void> {
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('workspaces')
    .update({ current_onboarding_step: stepId })
    .eq('id', workspaceId)

  if (error) {
    throw new Error(`Failed to set current onboarding step: ${error.message}`)
  }
}

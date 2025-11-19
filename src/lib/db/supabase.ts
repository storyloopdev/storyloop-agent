/**
 * Re-exports Supabase client creators for backward compatibility
 * Actual implementations are in @/lib/supabase/server
 */
export { createServerSupabaseClient, createSupabaseAdminClient, createAdminClient } from '@/lib/supabase/server'

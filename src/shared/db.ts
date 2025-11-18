/**
 * Database adapter for worker compatibility
 * Provides a unified interface for database access across the application
 */
export { createSupabaseAdminClient as db } from '@/lib/supabase/server'

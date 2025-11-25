/**
 * Supabase Database Layer
 * Main export file for database utilities
 */

// Client creators
export { createServerSupabaseClient, createSupabaseAdminClient } from '@/lib/supabase/server'

// Database types
export type { Database } from './database.types'

// Query helpers
export * from './queries'

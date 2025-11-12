/**
 * Supabase Database Layer
 * Main export file for database utilities
 */

// Client creators
export { createSupabaseServerClient, createSupabaseAdminClient } from './supabase'

// Database types
export type { Database } from './database.types'

// Query helpers
export * from './queries'

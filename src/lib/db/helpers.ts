import type { PostgrestError } from '@supabase/supabase-js'

/**
 * Handle Supabase query errors consistently
 *
 * PGRST116 = "The result contains 0 rows" - returned by .single() when no match
 * This is a data condition, not an error, so we treat it specially.
 *
 * @param error - PostgrestError from Supabase query
 * @param context - Human-readable description for error message (e.g., "Failed to find candidate")
 * @param nullOnNotFound - If true, PGRST116 errors return silently (caller handles null)
 * @throws Error with context message for all errors except PGRST116 when nullOnNotFound=true
 *
 * @example
 * // For queries where not-found is expected (e.g., findById)
 * const { data, error } = await supabase.from('users').select().eq('id', id).single()
 * handleQueryError(error, 'Failed to find user', true)
 * return data  // null if not found
 *
 * @example
 * // For queries where not-found is an error (e.g., required lookups)
 * const { data, error } = await supabase.from('configs').select().single()
 * handleQueryError(error, 'Failed to get config')  // throws on any error including not-found
 * return data
 */
export function handleQueryError(
  error: PostgrestError | null,
  context: string,
  nullOnNotFound = false
): void {
  if (!error) return

  // PGRST116: "The result contains 0 rows" - returned by .single() when no match
  if (error.code === 'PGRST116' && nullOnNotFound) {
    return // Caller expects null, not an error
  }

  throw new Error(`${context}: ${error.message}`)
}

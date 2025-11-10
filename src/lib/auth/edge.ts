/**
 * Edge-safe auth export
 *
 * This file re-exports only the `auth` function from NextAuth config,
 * avoiding the import chain that includes argon2 (which can't run in Edge Runtime).
 *
 * Use this import in middleware (Edge Runtime) instead of the full config.
 */

export { auth } from './config'

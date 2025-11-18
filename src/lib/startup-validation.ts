/**
 * Startup Validation Module
 *
 * Validates critical environment variables and configuration on application startup.
 * Fails fast with clear error messages to prevent runtime issues.
 */

import { createLogger } from './logger'
import { sharedEnv, getWebEnv } from '@shared/env'

const logger = createLogger({ module: 'startup-validation' })

export interface ValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

/**
 * Validate encryption key format (must be base64-encoded 32-byte key)
 */
function validateEncryptionKey(): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  try {
    const key = Buffer.from(sharedEnv.encryptionKey, 'base64')
    if (key.length !== 32) {
      errors.push(
        `ENCRYPTION_KEY must be a base64-encoded 32-byte key. Current key is ${key.length} bytes. ` +
        `Generate a new key with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
      )
    }
  } catch (error) {
    errors.push(
      `ENCRYPTION_KEY is not valid base64. ` +
      `Generate a new key with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
    )
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Validate database connection string format
 */
function validateDatabaseUrl(): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  const dbUrl = sharedEnv.databaseUrl

  // Check if it's a PostgreSQL connection string
  if (!dbUrl.startsWith('postgres://') && !dbUrl.startsWith('postgresql://')) {
    errors.push(
      'DATABASE_URL must be a PostgreSQL connection string starting with postgres:// or postgresql://'
    )
  }

  // Check if it includes required components
  if (!dbUrl.includes('@')) {
    errors.push('DATABASE_URL must include credentials (username@password)')
  }

  if (!dbUrl.includes(':5432') && !dbUrl.includes('/')) {
    warnings.push('DATABASE_URL should include port number (usually :5432)')
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Validate email configuration
 */
function validateEmailConfig(): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  const provider = sharedEnv.emailProvider

  if (provider === 'console') {
    warnings.push(
      'EMAIL_PROVIDER is set to "console" - emails will only be logged, not sent. ' +
      'Configure a real provider (resend, sendgrid, postmark) for production.'
    )
  }

  if (provider === 'resend' && !sharedEnv.resendApiKey) {
    errors.push('RESEND_API_KEY is required when EMAIL_PROVIDER is "resend"')
  }

  if (!sharedEnv.fromEmail.includes('@')) {
    errors.push('FROM_EMAIL must be a valid email address')
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Validate Supabase configuration (web only)
 */
function validateSupabaseConfig(): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  try {
    const webEnv = getWebEnv()

    if (!webEnv.NEXT_PUBLIC_SUPABASE_URL) {
      errors.push('NEXT_PUBLIC_SUPABASE_URL is required')
    }

    if (!webEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      errors.push('NEXT_PUBLIC_SUPABASE_ANON_KEY is required')
    }

    if (!webEnv.SUPABASE_SERVICE_ROLE_KEY) {
      errors.push('SUPABASE_SERVICE_ROLE_KEY is required')
    }

    // Check if service role key is being used as anon key (common mistake)
    if (webEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY === webEnv.SUPABASE_SERVICE_ROLE_KEY) {
      errors.push(
        'NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY must be different. ' +
        'Using service role key as anon key is a security risk.'
      )
    }
  } catch (error) {
    // Web env validation failed - this is expected in worker context
    warnings.push('Supabase configuration validation skipped (not in web context)')
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Validate NextAuth configuration (web only)
 */
function validateNextAuthConfig(): ValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  try {
    const webEnv = getWebEnv()

    if (!webEnv.NEXTAUTH_SECRET || webEnv.NEXTAUTH_SECRET.length < 32) {
      errors.push(
        'NEXTAUTH_SECRET must be at least 32 characters. ' +
        'Generate with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"'
      )
    }

    if (sharedEnv.nodeEnv === 'production' && !webEnv.NEXTAUTH_URL) {
      errors.push('NEXTAUTH_URL is required in production')
    }
  } catch (error) {
    // Web env validation failed - this is expected in worker context
    warnings.push('NextAuth configuration validation skipped (not in web context)')
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Run all startup validations
 */
export function validateStartupConfiguration(): ValidationResult {
  logger.info('Running startup configuration validation...')

  const validations = [
    { name: 'Encryption Key', result: validateEncryptionKey() },
    { name: 'Database URL', result: validateDatabaseUrl() },
    { name: 'Email Configuration', result: validateEmailConfig() },
    { name: 'Supabase Configuration', result: validateSupabaseConfig() },
    { name: 'NextAuth Configuration', result: validateNextAuthConfig() },
  ]

  const allErrors: string[] = []
  const allWarnings: string[] = []

  for (const validation of validations) {
    if (validation.result.errors.length > 0) {
      logger.error(`${validation.name} validation failed`, {
        errors: validation.result.errors,
      })
      allErrors.push(...validation.result.errors.map((e) => `[${validation.name}] ${e}`))
    }

    if (validation.result.warnings.length > 0) {
      logger.warn(`${validation.name} has warnings`, {
        warnings: validation.result.warnings,
      })
      allWarnings.push(...validation.result.warnings.map((w) => `[${validation.name}] ${w}`))
    }
  }

  const valid = allErrors.length === 0

  if (valid) {
    logger.info('Startup configuration validation passed', {
      warnings: allWarnings.length,
    })
  } else {
    logger.error('Startup configuration validation failed', {
      errors: allErrors.length,
      warnings: allWarnings.length,
    })
  }

  return {
    valid,
    errors: allErrors,
    warnings: allWarnings,
  }
}

/**
 * Validate configuration and exit if validation fails
 */
export function validateOrExit(): void {
  const result = validateStartupConfiguration()

  if (!result.valid) {
    console.error('\n❌ Startup validation failed:\n')
    for (const error of result.errors) {
      console.error(`  • ${error}`)
    }
    console.error('\n')
    process.exit(1)
  }

  if (result.warnings.length > 0) {
    console.warn('\n⚠️  Configuration warnings:\n')
    for (const warning of result.warnings) {
      console.warn(`  • ${warning}`)
    }
    console.warn('\n')
  }
}

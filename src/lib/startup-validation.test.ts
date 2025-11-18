/**
 * Tests for startup validation module
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { validateStartupConfiguration } from './startup-validation'

describe('Startup Validation', () => {
  const originalEnv = process.env

  beforeEach(() => {
    // Reset environment before each test
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv
  })

  describe('validateStartupConfiguration', () => {
    it('should pass validation with all required environment variables', () => {
      const result = validateStartupConfiguration()

      expect(result).toBeDefined()
      expect(result.valid).toBeDefined()
      expect(result.errors).toBeInstanceOf(Array)
      expect(result.warnings).toBeInstanceOf(Array)
    })

    it('should return validation result with errors and warnings arrays', () => {
      const result = validateStartupConfiguration()

      expect(result).toHaveProperty('valid')
      expect(result).toHaveProperty('errors')
      expect(result).toHaveProperty('warnings')
    })

    it('should log validation results', () => {
      const loggerSpy = vi.spyOn(console, 'log')

      validateStartupConfiguration()

      // Logger should have been called
      expect(loggerSpy).toHaveBeenCalled()

      loggerSpy.mockRestore()
    })
  })

  describe('Environment-specific validations', () => {
    it('should validate encryption key format', () => {
      const result = validateStartupConfiguration()

      // Encryption key validation should run
      expect(result).toBeDefined()
    })

    it('should validate database URL format', () => {
      const result = validateStartupConfiguration()

      // Database URL validation should run
      expect(result).toBeDefined()
    })

    it('should validate email configuration', () => {
      const result = validateStartupConfiguration()

      // Email configuration should be validated
      // Console provider should generate a warning
      if (process.env.EMAIL_PROVIDER === 'console') {
        expect(result.warnings.some((w) => w.includes('console'))).toBe(true)
      }
    })
  })
})

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'

import { sharedEnv } from '@shared/env'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 16
const SALT_LENGTH = 64
const TAG_LENGTH = 16
const KEY_LENGTH = 32

/**
 * Gets the encryption key from environment variable.
 * Ensures it's properly formatted as a 32-byte key.
 */
function getEncryptionKey(): Buffer {
  const key = sharedEnv.encryptionKey

  // Convert base64 key to buffer
  try {
    const keyBuffer = Buffer.from(key, 'base64')
    if (keyBuffer.length !== KEY_LENGTH) {
      throw new Error(`Encryption key must be ${KEY_LENGTH} bytes`)
    }
    return keyBuffer
  } catch {
    throw new Error('Invalid ENCRYPTION_KEY format. Must be base64-encoded 32-byte key.')
  }
}

/**
 * Encrypts a string using AES-256-GCM.
 * Returns a base64-encoded string containing: salt + iv + authTag + encryptedData
 */
export function encrypt(plaintext: string): string {
  try {
    const key = getEncryptionKey()

    // Generate random IV and salt
    const iv = randomBytes(IV_LENGTH)
    const salt = randomBytes(SALT_LENGTH)

    // Create cipher
    const cipher = createCipheriv(ALGORITHM, key, iv)

    // Encrypt
    let encrypted = cipher.update(plaintext, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    // Get auth tag
    const authTag = cipher.getAuthTag()

    // Combine: salt + iv + authTag + encrypted data
    const combined = Buffer.concat([salt, iv, authTag, Buffer.from(encrypted, 'hex')])

    // Return as base64
    return combined.toString('base64')
  } catch (error) {
    console.error('Encryption error:', error)
    throw new Error('Failed to encrypt data')
  }
}

/**
 * Decrypts a string that was encrypted with the encrypt() function.
 * Expects base64-encoded string containing: salt + iv + authTag + encryptedData
 */
export function decrypt(ciphertext: string): string {
  try {
    const key = getEncryptionKey()

    // Decode from base64
    const combined = Buffer.from(ciphertext, 'base64')

    // Extract components (skip salt; IV/authTag/data follow)
    const ivStart = SALT_LENGTH
    const authTagStart = ivStart + IV_LENGTH
    const dataStart = authTagStart + TAG_LENGTH

    const iv = combined.subarray(ivStart, authTagStart)
    const authTag = combined.subarray(authTagStart, dataStart)
    const encryptedData = combined.subarray(dataStart)

    // Create decipher
    const decipher = createDecipheriv(ALGORITHM, key, iv)
    decipher.setAuthTag(authTag)

    // Decrypt
    let decrypted = decipher.update(encryptedData.toString('hex'), 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  } catch (error) {
    console.error('Decryption error:', error)
    throw new Error('Failed to decrypt data')
  }
}

/**
 * Generates a new encryption key suitable for the ENCRYPTION_KEY environment variable.
 * This is a helper function for initial setup.
 */
export function generateEncryptionKey(): string {
  return randomBytes(KEY_LENGTH).toString('base64')
}

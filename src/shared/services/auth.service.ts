import { hash, verify } from '@node-rs/argon2'
import { User } from '@prisma/client'

import { userRepository } from '../repositories/user.repository'

export class AuthService {
  /**
   * Hashes a password using Argon2
   */
  async hashPassword(password: string): Promise<string> {
    return await hash(password, {
      memoryCost: 19456,
      timeCost: 2,
      outputLen: 32,
      parallelism: 1,
    })
  }

  /**
   * Verifies a password against a hash
   */
  async verifyPassword(hash: string, password: string): Promise<boolean> {
    try {
      return await verify(hash, password)
    } catch {
      return false
    }
  }

  /**
   * Registers a new user
   * First user automatically becomes admin
   */
  async registerUser(data: {
    email: string
    name?: string
    password: string
  }): Promise<Omit<User, 'passwordHash'>> {
    // Check if user already exists
    const existing = await userRepository.findByEmail(data.email)
    if (existing) {
      throw new Error('User with this email already exists')
    }

    // Hash password
    const passwordHash = await this.hashPassword(data.password)

    // Create user (first user becomes admin automatically)
    const user = await userRepository.create({
      email: data.email,
      name: data.name,
      passwordHash,
    })

    // Return user without password hash
    const userWithoutPassword = { ...user }
    delete (userWithoutPassword as { passwordHash?: string }).passwordHash
    return userWithoutPassword
  }

  /**
   * Authenticates a user with email and password
   */
  async authenticateUser(email: string, password: string): Promise<Omit<User, 'passwordHash'> | null> {
    const user = await userRepository.findByEmail(email)
    if (!user) {
      return null
    }

    const isValid = await this.verifyPassword(user.passwordHash, password)
    if (!isValid) {
      return null
    }

    // Return user without password hash
    const userWithoutPassword = { ...user }
    delete (userWithoutPassword as { passwordHash?: string }).passwordHash
    return userWithoutPassword
  }

  /**
   * Checks if any users exist (for setup flow)
   */
  async hasUsers(): Promise<boolean> {
    return await userRepository.hasUsers()
  }
}

// Export singleton instance
export const authService = new AuthService()

import { User, UserRole } from '@prisma/client'

import { BaseRepository } from './base.repository'

export class UserRepository extends BaseRepository {
  /**
   * Checks if any users exist in the database
   */
  async hasUsers(): Promise<boolean> {
    return this.execute(async () => {
      const count = await this.prisma!.user.count()
      return count > 0
    })
  }

  /**
   * Gets user by username
   */
  async findByUsername(username: string): Promise<User | null> {
    return this.execute(async () => {
      return await this.prisma!.user.findUnique({
        where: { username },
      })
    })
  }

  /**
   * Gets user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.execute(async () => {
      return await this.prisma!.user.findUnique({
        where: { email },
      })
    })
  }

  /**
   * Gets user by ID
   */
  async findById(id: string): Promise<User | null> {
    return this.execute(async () => {
      return await this.prisma!.user.findUnique({
        where: { id },
      })
    })
  }

  /**
   * Creates a new user
   * If this is the first user, they become an admin
   */
  async create(data: {
    username: string
    email: string
    name?: string
    passwordHash: string
  }): Promise<User> {
    return this.execute(async () => {
      const hasExistingUsers = await this.hasUsers()
      const role: UserRole = hasExistingUsers ? 'USER' : 'ADMIN'

      return await this.prisma!.user.create({
        data: {
          ...data,
          role,
        },
      })
    })
  }

  /**
   * Gets all users (admin only)
   */
  async findAll(): Promise<User[]> {
    return this.execute(async () => {
      return await this.prisma!.user.findMany({
        orderBy: { createdAt: 'asc' },
      })
    })
  }

  /**
   * Updates user role
   */
  async updateRole(userId: string, role: UserRole): Promise<User> {
    return this.execute(async () => {
      return await this.prisma!.user.update({
        where: { id: userId },
        data: { role },
      })
    })
  }
}

// Export singleton instance
export const userRepository = new UserRepository()

import { prisma } from '../db'

/**
 * Base repository class providing common database operations.
 * All specific repositories should extend this class.
 */
export class BaseRepository {
  protected prisma = prisma

  /**
   * Wraps repository operations with consistent error handling
   */
  protected async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (!this.prisma) {
      throw new Error('Database not available')
    }

    try {
      return await operation()
    } catch (error) {
      console.error('Repository operation failed:', error)
      throw error
    }
  }
}

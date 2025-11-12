import type { Database } from '@/lib/db/database.types'
import { JobPlugin, Logger } from './interfaces'

type BackgroundJobType = Database['public']['Enums']['background_job_type']

/**
 * Plugin registry manages job plugins
 *
 * Provides centralized registration and lookup of job handlers.
 * Validates plugins on registration and prevents duplicates.
 */
export class PluginRegistry {
  private plugins = new Map<BackgroundJobType, JobPlugin>()

  constructor(private readonly logger: Logger) {}

  /**
   * Register a job plugin
   *
   * @param plugin - The plugin to register
   * @throws Error if plugin for this type already registered
   */
  async register(plugin: JobPlugin): Promise<void> {
    if (this.plugins.has(plugin.type)) {
      throw new Error(`Plugin already registered for job type: ${plugin.type}`)
    }

    this.logger.info('Registering plugin', {
      type: plugin.type,
      name: plugin.name,
      version: plugin.version,
    })

    // Call lifecycle hook if present
    if (plugin.onRegister) {
      await plugin.onRegister()
    }

    this.plugins.set(plugin.type, plugin)

    this.logger.info('Plugin registered successfully', {
      type: plugin.type,
    })
  }

  /**
   * Unregister a plugin
   *
   * @param type - The job type to unregister
   */
  async unregister(type: BackgroundJobType): Promise<void> {
    const plugin = this.plugins.get(type)
    if (!plugin) {
      return
    }

    this.logger.info('Unregistering plugin', {
      type: plugin.type,
      name: plugin.name,
    })

    // Call lifecycle hook if present
    if (plugin.onUnregister) {
      await plugin.onUnregister()
    }

    this.plugins.delete(type)

    this.logger.info('Plugin unregistered', { type })
  }

  /**
   * Get plugin by job type
   *
   * @param type - The job type
   * @returns The plugin or undefined if not found
   */
  get(type: BackgroundJobType): JobPlugin | undefined {
    return this.plugins.get(type)
  }

  /**
   * Check if a plugin is registered for a job type
   */
  has(type: BackgroundJobType): boolean {
    return this.plugins.has(type)
  }

  /**
   * Get all registered plugins
   */
  getAll(): JobPlugin[] {
    return Array.from(this.plugins.values())
  }

  /**
   * Get all registered job types
   */
  getRegisteredTypes(): BackgroundJobType[] {
    return Array.from(this.plugins.keys())
  }

  /**
   * Get plugin map for job executor
   */
  getPluginMap(): Map<string, JobPlugin> {
    return this.plugins
  }

  /**
   * Unregister all plugins (for shutdown)
   */
  async unregisterAll(): Promise<void> {
    const types = Array.from(this.plugins.keys())

    for (const type of types) {
      await this.unregister(type)
    }

    this.logger.info('All plugins unregistered')
  }

  /**
   * Run health checks on all plugins
   */
  async checkHealth(): Promise<Map<BackgroundJobType, { healthy: boolean; message?: string }>> {
    const results = new Map<BackgroundJobType, { healthy: boolean; message?: string }>()

    for (const [type, plugin] of this.plugins.entries()) {
      if (plugin.healthCheck) {
        try {
          const health = await plugin.healthCheck()
          results.set(type, {
            healthy: health.healthy,
            message: health.message,
          })
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error)
          results.set(type, {
            healthy: false,
            message: `Health check failed: ${errorMessage}`,
          })
        }
      } else {
        results.set(type, { healthy: true })
      }
    }

    return results
  }
}

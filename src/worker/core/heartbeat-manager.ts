import type { Database } from '@/lib/db/database.types'
import { updateHeartbeat, getAgentConfig } from '@/lib/db/queries/agents'
import { Logger } from './interfaces'

type AgentStatus = Database['public']['Enums']['agent_status']

/**
 * Heartbeat manager handles periodic agent health updates
 *
 * Sends heartbeat signals to the database to indicate the worker is alive.
 * Also polls for configuration changes (enabled status).
 */
type AgentType = Database['public']['Enums']['agent_type']

export class HeartbeatManager {
  private heartbeatInterval: NodeJS.Timeout | null = null
  private configPollInterval: NodeJS.Timeout | null = null
  private isProcessing = false
  private isEnabled = true

  constructor(
    private readonly workerId: string,
    private readonly agentType: AgentType,
    private readonly heartbeatIntervalMs: number,
    private readonly configPollIntervalMs: number,
    private readonly logger: Logger,
  ) {}

  /**
   * Start sending periodic heartbeats
   */
  start(): void {
    this.logger.info('Starting heartbeat manager', {
      heartbeatIntervalMs: this.heartbeatIntervalMs,
      configPollIntervalMs: this.configPollIntervalMs,
    })

    // Start heartbeat interval
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat().catch((error) => {
        this.logger.error('Heartbeat failed', { error })
      })
    }, this.heartbeatIntervalMs)

    // Start config polling interval
    this.configPollInterval = setInterval(() => {
      this.pollConfig().catch((error) => {
        this.logger.error('Config poll failed', { error })
      })
    }, this.configPollIntervalMs)

    // Send initial heartbeat immediately
    this.sendHeartbeat().catch((error) => {
      this.logger.error('Initial heartbeat failed', { error })
    })
  }

  /**
   * Stop sending heartbeats
   */
  stop(): void {
    this.logger.info('Stopping heartbeat manager')

    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
      this.heartbeatInterval = null
    }

    if (this.configPollInterval) {
      clearInterval(this.configPollInterval)
      this.configPollInterval = null
    }
  }

  /**
   * Update processing status
   */
  setProcessing(isProcessing: boolean): void {
    this.isProcessing = isProcessing
  }

  /**
   * Check if agent is enabled
   */
  isAgentEnabled(): boolean {
    return this.isEnabled
  }

  /**
   * Send heartbeat to update agent status
   */
  private async sendHeartbeat(): Promise<void> {
    try {
      const status: AgentStatus = this.isProcessing ? 'PROCESSING' : 'IDLE'
      await updateHeartbeat(this.workerId, status)
    } catch (error) {
      this.logger.error('Failed to send heartbeat', { error })
    }
  }

  /**
   * Poll for configuration changes (enabled status)
   */
  private async pollConfig(): Promise<void> {
    try {
      const agent = await getAgentConfig(this.workerId, this.agentType)
      if (!agent) {
        this.logger.warn('Agent not found during config poll')
        return
      }

      if (agent.enabled !== this.isEnabled) {
        const previousState = this.isEnabled
        this.isEnabled = agent.enabled

        this.logger.info(`Agent ${this.isEnabled ? 'enabled' : 'disabled'}`, {
          previous: previousState,
          current: this.isEnabled,
        })
      }
    } catch (error) {
      this.logger.error('Failed to poll config', { error })
    }
  }
}

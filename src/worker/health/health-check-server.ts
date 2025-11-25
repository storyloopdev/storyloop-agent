import { createServer, Server } from 'http'
import { Logger, RateLimiterStatus } from '../core/interfaces'

/**
 * Health status response
 */
export interface HealthResponse {
  status: 'healthy' | 'unhealthy'
  workerId: string
  agentType: string
  workerTypes: string[]
  enabled: boolean
  activeJobs?: number
  concurrency: number
  rateLimit?: RateLimiterStatus
  timestamp: string
}

/**
 * Health check server provides HTTP endpoint for monitoring
 *
 * Exposes worker health status at /health endpoint.
 * Used by Docker health checks, Kubernetes probes, and monitoring tools.
 */
export class HealthCheckServer {
  private server: Server | null = null

  constructor(
    private readonly port: number,
    private readonly logger: Logger,
    private readonly getHealthStatus: () => HealthResponse,
  ) {}

  /**
   * Start the health check HTTP server
   */
  start(): void {
    this.server = createServer((req, res) => {
      if (req.url === '/health') {
        try {
          const health = this.getHealthStatus()

          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify(health, null, 2))
        } catch (error) {
          this.logger.error('Health check failed', { error })
          res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ status: 'unhealthy', error: String(error) }))
        }
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' })
        res.end('Not Found')
      }
    })

    this.server.listen(this.port, () => {
      this.logger.info(`Health check server listening on port ${this.port}`)
    })
  }

  /**
   * Stop the health check server
   */
  async stop(): Promise<void> {
    if (!this.server) {
      return
    }

    return new Promise((resolve, reject) => {
      this.server!.close((err) => {
        if (err) {
          this.logger.error('Failed to close health check server', { error: err })
          reject(err)
        } else {
          this.logger.info('Health check server closed')
          resolve()
        }
      })
    })
  }
}

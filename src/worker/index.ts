/**
 * Worker Entry Point
 *
 * Supports parallel running of old and new worker implementations via feature flag.
 * Set USE_NEW_WORKER=true to use the redesigned architecture.
 */

import { start as startNewWorker } from './bootstrap'
import { startWorker as startOldWorker } from './task-worker'

const USE_NEW_WORKER = process.env.USE_NEW_WORKER === 'true'

async function main() {
  if (USE_NEW_WORKER) {
    console.log('Starting NEW worker architecture (USE_NEW_WORKER=true)')
    await startNewWorker()
  } else {
    console.log('Starting OLD worker architecture (USE_NEW_WORKER=false)')
    await startOldWorker()
  }
}

// Only start if not in test environment
if (process.env.NODE_ENV !== 'test') {
  main().catch((error) => {
    console.error('Fatal worker error:', error)
    process.exit(1)
  })
}

// Export for programmatic usage
export { startNewWorker, startOldWorker }
export { bootstrap } from './bootstrap'

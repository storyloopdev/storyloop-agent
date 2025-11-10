import { NextRequest, NextResponse } from 'next/server'

import { backgroundJobRepository } from '@shared/repositories/background-job.repository'
import { processPendingClaritySuggestionJobs } from '@shared/jobs/manual-runner'
import { requireAdminApi } from '@/lib/auth/api-guards'

/**
 * GET /api/admin/jobs
 * Returns job statistics and failed jobs for monitoring
 * Defense-in-depth: Verifies admin role inside handler (not just middleware)
 */
export async function GET(request: NextRequest) {
  // Verify admin access (defense-in-depth)
  const authResult = await requireAdminApi()
  if (authResult instanceof NextResponse) return authResult

  try {
    const [stats, failedJobs, pendingCount] = await Promise.all([
      backgroundJobRepository.getJobStats(),
      backgroundJobRepository.getFailedJobs(50),
      backgroundJobRepository.getPendingJobCount(),
    ])

    return NextResponse.json({
      stats,
      pendingCount,
      failedJobs: failedJobs.map((job) => ({
        id: job.id,
        type: job.type,
        attempts: job.attempts,
        maxAttempts: job.maxAttempts,
        lastError: job.lastError,
        runAt: job.runAt.toISOString(),
        createdAt: job.createdAt.toISOString(),
        updatedAt: job.updatedAt.toISOString(),
        payload: job.payload,
      })),
    })
  } catch (error) {
    console.error('[Admin API] Failed to fetch job stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch job statistics' },
      { status: 500 },
    )
  }
}

/**
 * POST /api/admin/jobs/retry
 * Retries a failed job by ID or processes all pending jobs
 * Defense-in-depth: Verifies admin role inside handler (not just middleware)
 */
export async function POST(request: NextRequest) {
  // Verify admin access (defense-in-depth)
  const authResult = await requireAdminApi()
  if (authResult instanceof NextResponse) return authResult

  try {
    const body = await request.json()
    const { action, jobId } = body

    if (action === 'retry' && jobId) {
      // Retry specific failed job
      const job = await backgroundJobRepository.findById(jobId)
      if (!job) {
        return NextResponse.json({ error: 'Job not found' }, { status: 404 })
      }

      if (job.status !== 'FAILED') {
        return NextResponse.json(
          { error: 'Job is not in FAILED status' },
          { status: 400 },
        )
      }

      await backgroundJobRepository.updateStatus(jobId, 'PENDING', {
        runAt: new Date(),
        lastError: null,
      })

      return NextResponse.json({
        success: true,
        message: `Job ${jobId} marked for retry`,
      })
    }

    if (action === 'process') {
      // Manually trigger job processing
      await processPendingClaritySuggestionJobs()
      return NextResponse.json({
        success: true,
        message: 'Job processing triggered',
      })
    }

    return NextResponse.json(
      { error: 'Invalid action. Use "retry" or "process"' },
      { status: 400 },
    )
  } catch (error) {
    console.error('[Admin API] Failed to process request:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 },
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'

import { requireAdminApi } from '@/lib/auth/api-guards'
import { getCurrentWorkspaceId } from '@/lib/workspace/context'
import {
  fetchAIUsageSummary,
  fetchAIUsageTrend,
  fetchActiveUsersTrend,
} from '@/lib/api/analytics/server'
import { calculateAICost, getModelPricingList } from '@/lib/services/azure-pricing.service'
import type { DateRange } from '@/lib/api/analytics/types'

/**
 * GET /api/admin/operations
 * Returns operational metrics for the operations dashboard
 * - AI usage summary with estimated costs
 * - AI usage trend
 * - Active users trend
 */
export async function GET(request: NextRequest) {
  // Verify admin access (defense-in-depth)
  const authResult = await requireAdminApi()
  if (authResult instanceof NextResponse) return authResult

  const workspaceId = await getCurrentWorkspaceId()
  if (!workspaceId) {
    return NextResponse.json({ error: 'No workspace selected' }, { status: 400 })
  }

  // Parse date range from query params
  const { searchParams } = new URL(request.url)
  const range = (searchParams.get('range') || '30D') as DateRange

  try {
    // Fetch all data in parallel
    const [aiUsageSummary, aiUsageTrend, activeUsersTrend, modelPricing] = await Promise.all([
      fetchAIUsageSummary(workspaceId, range),
      fetchAIUsageTrend(workspaceId, range),
      fetchActiveUsersTrend(workspaceId, range),
      getModelPricingList(),
    ])

    // Calculate estimated costs from trend data
    let estimatedCost = 0
    const costTrend: Array<{
      date: string
      cost: number
      requests: number
      tokens: number
    }> = []

    for (const day of aiUsageTrend) {
      // Calculate cost for this day's tokens
      // Note: This is approximate since we don't track model per request in the trend
      // We use gpt-4o as the default for cost calculation
      const dayCost = await calculateAICost(
        'gpt-4o',
        day.prompt_tokens,
        day.completion_tokens
      )
      estimatedCost += dayCost
      costTrend.push({
        date: day.date,
        cost: dayCost,
        requests: day.requests,
        tokens: day.total_tokens,
      })
    }

    return NextResponse.json({
      summary: {
        totalRequests: aiUsageSummary?.total_requests ?? 0,
        successfulRequests: aiUsageSummary?.successful_requests ?? 0,
        failedRequests: aiUsageSummary?.failed_requests ?? 0,
        totalPromptTokens: aiUsageSummary?.total_prompt_tokens ?? 0,
        totalCompletionTokens: aiUsageSummary?.total_completion_tokens ?? 0,
        totalTokens: aiUsageSummary?.total_tokens ?? 0,
        avgLatencyMs: aiUsageSummary?.avg_latency_ms ?? 0,
        p95LatencyMs: aiUsageSummary?.p95_latency_ms ?? 0,
        candidatesProcessed: aiUsageSummary?.candidates_processed ?? 0,
        estimatedCost: Math.round(estimatedCost * 100) / 100, // Round to 2 decimals
      },
      costTrend,
      activeUsers: activeUsersTrend.map(day => ({
        date: day.date,
        uniqueUsers: day.unique_users,
        totalReviews: day.total_reviews,
      })),
      pricing: modelPricing.slice(0, 10), // Top 10 models for reference
    })
  } catch (error) {
    console.error('[Admin API] Failed to fetch operations data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch operations data' },
      { status: 500 }
    )
  }
}

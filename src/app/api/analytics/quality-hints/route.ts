import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { qualityPatternService } from '@/lib/services/quality-pattern.service'
import type { FieldType } from '@/lib/db/queries/analytics'

/**
 * GET /api/analytics/quality-hints
 *
 * Analyze content and return quality hints for the review interface.
 *
 * Query params:
 * - content: The text content to analyze
 * - fieldType: TITLE | DESCRIPTION | ACCEPTANCE_CRITERIA
 * - workspaceId: The workspace ID (for context-aware hints)
 */
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const supabase = await createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse query params
    const { searchParams } = new URL(request.url)
    const content = searchParams.get('content')
    const fieldType = searchParams.get('fieldType') as FieldType | null
    const workspaceId = searchParams.get('workspaceId')

    if (!content || !fieldType) {
      return NextResponse.json(
        { error: 'Missing required parameters: content, fieldType' },
        { status: 400 }
      )
    }

    // Analyze content
    const patterns = qualityPatternService.analyzeContent(content, fieldType)

    // Get guidance for detected patterns
    const hints = qualityPatternService.getGuidanceForPatterns(patterns)

    // Get workspace-specific pattern statistics if workspaceId provided
    let workspaceContext = null
    if (workspaceId) {
      const { data: topPatterns } = await supabase
        .from('quality_patterns')
        .select('pattern_type, pattern_name, occurrence_count')
        .eq('workspace_id', workspaceId)
        .order('occurrence_count', { ascending: false })
        .limit(3)

      workspaceContext = {
        commonPatterns: topPatterns || [],
      }
    }

    return NextResponse.json({
      patterns: patterns.map(p => ({
        type: p.type,
        confidence: p.confidence,
        matches: p.matches,
      })),
      hints,
      workspaceContext,
    })
  } catch (error) {
    console.error('Quality hints error:', error)
    return NextResponse.json(
      { error: 'Failed to analyze content' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/analytics/quality-hints/analyze
 *
 * Trigger pattern analysis for rejected candidates in a workspace.
 * Admin-only endpoint.
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const supabase = await createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Parse body
    const body = await request.json()
    const { workspaceId, limit = 100 } = body

    if (!workspaceId) {
      return NextResponse.json(
        { error: 'Missing required parameter: workspaceId' },
        { status: 400 }
      )
    }

    // Verify user has access to workspace
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', user.id)
      .single()

    if (!membership || !['ADMIN', 'OWNER'].includes(membership.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      )
    }

    // Run analysis
    const result = await qualityPatternService.analyzeRejectedCandidates(
      workspaceId,
      { limit }
    )

    return NextResponse.json({
      success: true,
      ...result,
    })
  } catch (error) {
    console.error('Pattern analysis error:', error)
    return NextResponse.json(
      { error: 'Failed to analyze patterns' },
      { status: 500 }
    )
  }
}

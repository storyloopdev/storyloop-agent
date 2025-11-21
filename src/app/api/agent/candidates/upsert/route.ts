import { NextRequest, NextResponse } from 'next/server'
import { authenticateAgent } from '@/lib/db/queries/agent-keys'
import { findCandidateByAdoId, findCandidateByAdoIdAndField, createCandidate, updateCandidate } from '@/lib/db/queries/candidates'
import type { UpsertCandidatesRequest } from '@/lib/db/types/agent.types'
import type { Json } from '@/lib/db/database.types'

/**
 * POST /api/agent/candidates/upsert
 * Upsert candidates from ADO sync (agent-side mutation)
 */
export async function POST(request: NextRequest) {
  try {
    // Authenticate agent
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization header required' },
        { status: 401 }
      )
    }

    const apiKey = authHeader.slice(7)
    const authResult = await authenticateAgent(apiKey)

    if (!authResult) {
      return NextResponse.json(
        { error: 'Invalid or expired API key' },
        { status: 401 }
      )
    }

    if (!authResult.enabled) {
      return NextResponse.json(
        { error: 'Agent is disabled' },
        { status: 403 }
      )
    }

    // Parse request body
    const body = await request.json() as UpsertCandidatesRequest

    if (!body.candidates || !Array.isArray(body.candidates)) {
      return NextResponse.json(
        { error: 'Candidates array is required' },
        { status: 400 }
      )
    }

    // Process each candidate
    let imported = 0
    let updated = 0
    let skipped = 0

    for (const candidateData of body.candidates) {
      try {
        // For metadata-only sync, we need to create candidates for each field type
        const fieldTypes = ['TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA'] as const

        for (const field of fieldTypes) {
          // Check if candidate exists by ADO work item ID and field
          const existing = await findCandidateByAdoIdAndField(
            candidateData.ado_work_item_id,
            field,
            authResult.workspace_id
          )

          if (existing) {
            // Update metadata (dates and context)
            const hasChanged =
              existing.ado_changed_date !== candidateData.ado_changed_date ||
              JSON.stringify(existing.context) !== JSON.stringify(candidateData.context)

            if (hasChanged) {
              await updateCandidate(
                existing.id,
                {
                  // For ADO_WORK_ITEM, we don't update text content (fetched on-demand)
                  // Only update metadata
                  ado_changed_date: candidateData.ado_changed_date,
                  ado_created_date: candidateData.ado_created_date,
                  context: candidateData.context as Json,
                },
                authResult.workspace_id
              )
              updated++
            } else {
              skipped++
            }
          } else {
            // Create new candidate (no text content for ADO_WORK_ITEM)
            await createCandidate(
              {
                slug: `${candidateData.ado_work_item_id}-${field.toLowerCase()}`,
                // Text fields are NULL for ADO_WORK_ITEM (fetched on-demand)
                title: null,
                description: null,
                acceptance_criteria: null,
                field,
                kind: 'ADO_WORK_ITEM',
                status: 'PENDING',
                ado_work_item_id: candidateData.ado_work_item_id,
                ado_changed_date: candidateData.ado_changed_date,
                ado_created_date: candidateData.ado_created_date,
                context: candidateData.context as Json,
              },
              authResult.workspace_id
            )
            imported++
          }
        }
      } catch (error: any) {
        console.error(`Failed to process candidate ${candidateData.ado_work_item_id}:`, error.message)
        // Continue processing other candidates
      }
    }

    return NextResponse.json({
      imported,
      updated,
      skipped,
      total: body.candidates.length,
    })
  } catch (error) {
    console.error('Candidates upsert error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * Generate a URL-friendly slug from a title
 */
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)
}
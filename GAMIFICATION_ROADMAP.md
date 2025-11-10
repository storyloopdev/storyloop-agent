# Leaderboard Implementation Roadmap

**Status:** Foundation Complete (Phase 0)
**Last Updated:** 2025-11-10
**Estimated Total Time:** 4-5 weeks

---

## Overview

This document outlines the implementation plan for adding a leaderboard system to **adno**. The system allows AI-generated suggestions to require team consensus before being marked as approved, with points awarded to reviewers based on their participation.

### Key Design Principles

1. **Settings Table**: Renamed from `ADOConfiguration` for better semantics
2. **CandidateKind Enum**: Replaces `isSuggestion` boolean (`ADO_WORK_ITEM`, `AI_SUGGESTION`, `APPROVED_SUGGESTION`)
3. **Immutable Point Ledger**: `PointEvent` table tracks all point awards
4. **Always-On**: No feature flag—leaderboard is core functionality
5. **Time-Based Calculation**: Points calculated from events, no denormalization
6. **Idempotent Awards**: Unique constraints prevent duplicate point events

---

## Phase 0: Foundation ✅ COMPLETED

### Database Schema Changes

**Models Updated:**

- ✅ `Settings` (renamed from `ADOConfiguration`):
  - Added `approvalThreshold: Int @default(3)`
  - Added `suggestionPoints: Int @default(10)`
  - Added `firstApprovalBonus: Int @default(5)`
  - Added `clarityVotePoints: Int @default(1)`
  - Removed `@@map("ADOConfiguration")` - clean rename

- ✅ `Candidate`:
  - Added `kind: CandidateKind @default(ADO_WORK_ITEM)`
  - Added `approvalCount: Int @default(0)`
  - Added `approvalReached: Boolean @default(false)`
  - Removed `isSuggestion` (cleanly replaced)

- ✅ `Vote`:
  - Added unique constraint `@@unique([candidateId, reviewerId])`
  - Added index `@@index([candidateId, createdAt])`

- ✅ `User`:
  - No denormalized stats—pure event sourcing

- ✅ `PointEvent` (NEW):
  - Immutable ledger with idempotency via unique constraint
  - Foreign keys to User and Candidate
  - Indexes for time-based queries

**Enums Added:**

- ✅ `CandidateKind`: `ADO_WORK_ITEM`, `AI_SUGGESTION`, `APPROVED_SUGGESTION`
- ✅ `PointEventType`: `CLARITY_VOTE`, `SUGGESTION_APPROVED`, `FIRST_APPROVAL`
- ✅ `BackgroundJobType` + `AgentType`: Added `CONSENSUS_EVALUATION`

### Code Updates

- ✅ Created `PointEventRepository` with methods:
  - `awardPoints()` - Idempotent point creation
  - `getLeaderboard()` - Time-based rankings (week/month/alltime)
  - `getUserPointSummary()` - Individual stats (calculated from events)
  - `getPointsForCandidate()` - Audit trail per candidate
  - `hasAwardedPoints()` - Idempotency check
  - `getStatistics()` - System-wide metrics

- ✅ Updated `SetupRepository`, `SetupService`, `ADOConfigTab` to use `Settings`

---

## Phase 1: Voting Integration & Point Awards (Week 1)

**Goal:** Award points for voting actions and track approval progress.

### 1.1 Update Voting Actions

**File:** `src/app/(app)/review/actions.ts`

```typescript
import { pointEventRepository } from '@shared/repositories/point-event.repository'
import { backgroundJobRepository } from '@shared/repositories/background-job.repository'
import { candidateRepository } from '@shared/repositories/candidate.repository'
import { setupRepository } from '@shared/repositories/setup.repository'

export const voteYes = authAction
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    const candidate = await candidateRepository.findById(payload.candidateId)
    if (!candidate) throw new Error('Candidate not found')

    // Create vote (unique constraint prevents duplicates)
    await voteRepository.create({
      candidateId: payload.candidateId,
      resolution: 'YES',
      reviewerId: ctx.userId,
    })

    // Get point values from settings
    const settings = await setupRepository.getConfiguration()
    const clarityVotePoints = settings?.clarityVotePoints ?? 1

    // Award point for clarity vote
    const pointsAwarded = await pointEventRepository.awardPoints({
      userId: ctx.userId,
      pointValue: clarityVotePoints,
      eventType: 'CLARITY_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { field: candidate.field, resolution: 'YES' },
    })

    // If AI suggestion, increment approval count
    if (candidate.kind === 'AI_SUGGESTION') {
      await candidateRepository.incrementApprovalCount(payload.candidateId)

      // Enqueue consensus evaluation job
      await backgroundJobRepository.enqueue({
        type: 'CONSENSUS_EVALUATION',
        payload: { candidateId: payload.candidateId },
        uniqueKey: `consensus:${payload.candidateId}`,
      })
    }

    // Fetch next candidate
    const nextCandidate = await feedService.getNextCandidate()

    return {
      success: true,
      pointsAwarded: pointsAwarded ? clarityVotePoints : 0,
      nextCandidate,
    }
  })

export const voteNo = authAction
  .schema(VoteNoSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    const candidate = await candidateRepository.findById(payload.candidateId)
    if (!candidate) throw new Error('Candidate not found')

    await voteRepository.create({
      candidateId: payload.candidateId,
      resolution: 'NO',
      reviewerId: ctx.userId,
    })

    // Get point values from settings
    const settings = await setupRepository.getConfiguration()
    const clarityVotePoints = settings?.clarityVotePoints ?? 1

    // Award point for clarity vote
    const pointsAwarded = await pointEventRepository.awardPoints({
      userId: ctx.userId,
      pointValue: clarityVotePoints,
      eventType: 'CLARITY_VOTE',
      sourceCandidateId: payload.candidateId,
      metadata: { field: candidate.field, resolution: 'NO' },
    })

    const nextCandidate = await feedService.getNextCandidate()

    return {
      success: true,
      pointsAwarded: pointsAwarded ? clarityVotePoints : 0,
      nextCandidate,
    }
  })
```

### 1.2 Add Candidate Repository Methods

**File:** `src/shared/repositories/candidate.repository.ts`

```typescript
/**
 * Increment approval count for a candidate (atomic)
 */
async incrementApprovalCount(candidateId: string): Promise<Candidate> {
  return this.execute(async () => {
    return await this.prisma!.candidate.update({
      where: { id: candidateId },
      data: { approvalCount: { increment: 1 } },
    })
  })
}

/**
 * Find AI suggestions that have reached approval threshold
 */
async findPendingSuggestionsForConsensus(threshold: number): Promise<Candidate[]> {
  return this.execute(async () => {
    return await this.prisma!.candidate.findMany({
      where: {
        kind: 'AI_SUGGESTION',
        status: 'PENDING',
        approvalReached: false,
        approvalCount: { gte: threshold },
      },
      include: {
        votes: {
          where: { resolution: 'YES' },
          orderBy: { createdAt: 'asc' },
        },
      },
    })
  })
}
```

### 1.3 Add Background Job Repository Method

**File:** `src/shared/repositories/background-job.repository.ts`

```typescript
/**
 * Enqueue a background job with optional unique key for idempotency
 */
async enqueue(data: {
  type: BackgroundJobType
  payload?: any
  uniqueKey?: string
  runAt?: Date
}): Promise<BackgroundJob> {
  return this.execute(async () => {
    return await this.prisma!.backgroundJob.create({
      data: {
        type: data.type,
        payload: data.payload,
        uniqueKey: data.uniqueKey,
        runAt: data.runAt ?? new Date(),
      },
    })
  })
}
```

### 1.4 Update Shared Types

**File:** `src/shared/types.ts`

```typescript
export interface VoteResponse {
  success: boolean
  pointsAwarded: number
  nextCandidate?: ReviewCandidate | null
}
```

---

## Phase 2: Consensus Evaluation Worker (Week 2)

**Goal:** Implement background job to detect consensus and award points.

### 2.1 Create Consensus Service

**File:** `src/shared/jobs/consensus.service.ts` (NEW)

```typescript
import { setupRepository } from '../repositories/setup.repository'
import { candidateRepository } from '../repositories/candidate.repository'
import { pointEventRepository } from '../repositories/point-event.repository'
import { prisma } from '../db'
import type { BackgroundJob } from '@prisma/client'

export async function processConsensusEvaluation(job: BackgroundJob): Promise<{ success: boolean; message?: string; error?: string }> {
  const { candidateId } = job.payload as { candidateId: string }

  const settings = await setupRepository.getConfiguration()
  if (!settings) {
    return { success: false, error: 'Settings not found' }
  }

  const threshold = settings.approvalThreshold
  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    include: {
      votes: {
        where: { resolution: 'YES', reviewerId: { not: null } },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!candidate) {
    return { success: false, error: 'Candidate not found' }
  }

  if (candidate.kind !== 'AI_SUGGESTION') {
    return { success: true, message: 'Not an AI suggestion' }
  }

  if (candidate.approvalReached) {
    return { success: true, message: 'Already approved' }
  }

  const approvals = candidate.votes.filter((v) => v.reviewerId)
  if (approvals.length < threshold) {
    return { success: true, message: `Not enough approvals: ${approvals.length}/${threshold}` }
  }

  // Freeze approvals and award points (transaction)
  const suggestionPoints = settings.suggestionPoints
  const firstApprovalBonus = settings.firstApprovalBonus

  await prisma.$transaction(async (tx) => {
    // Mark candidate as approved
    await tx.candidate.update({
      where: { id: candidateId },
      data: {
        kind: 'APPROVED_SUGGESTION',
        status: 'ACCEPTED',
        approvalReached: true,
      },
    })

    // Award points to all approvers
    for (const vote of approvals) {
      await pointEventRepository.awardPoints({
        userId: vote.reviewerId!,
        pointValue: suggestionPoints,
        eventType: 'SUGGESTION_APPROVED',
        sourceCandidateId: candidateId,
      })
    }

    // Award first approver bonus
    const firstApprover = approvals[0]
    if (firstApprover) {
      await pointEventRepository.awardPoints({
        userId: firstApprover.reviewerId!,
        pointValue: firstApprovalBonus,
        eventType: 'FIRST_APPROVAL',
        sourceCandidateId: candidateId,
      })
    }
  })

  const totalPoints = approvals.length * suggestionPoints + firstApprovalBonus
  return {
    success: true,
    message: `Approved with ${approvals.length} votes, ${totalPoints} points awarded`,
  }
}
```

### 2.2 Register Worker Handler

**File:** `src/worker/job-worker.ts`

```typescript
import { processConsensusEvaluation } from '../shared/jobs/consensus.service'
import { BackgroundJobType } from '@prisma/client'

const jobHandlers = new Map<BackgroundJobType, JobHandler>([
  [BackgroundJobType.CLARITY_SUGGESTION, createSuggestionHandler()],
  [BackgroundJobType.ADO_SYNC, createAdoSyncHandler()],
  [BackgroundJobType.CONSENSUS_EVALUATION, async (job) => {
    const result = await processConsensusEvaluation(job)
    return result
  }],
])
```

### 2.3 Update Docker Compose for Consensus Worker

**File:** `docker-compose.yml`

```yaml
  worker-consensus:
    build: .
    command: npm run worker
    environment:
      WORKER_ID: worker-consensus-1
      WORKER_TYPES: CONSENSUS_EVALUATION
      POLL_INTERVAL_MS: 10000
      MAX_CONCURRENT_JOBS: 5
      LOCK_TIMEOUT_MS: 120000
      DATABASE_URL: postgresql://adno:development@db:5432/adno_dev
      ENCRYPTION_KEY: ${ENCRYPTION_KEY}
    depends_on:
      - db
    restart: unless-stopped
```

---

## Phase 3: Leaderboard UI (Week 3)

**Goal:** Build public leaderboard pages with time-based rankings.

### 3.1 Create Leaderboard Page

**File:** `src/app/(app)/leaderboard/page.tsx` (NEW)

```tsx
import { Suspense } from 'react'
import { pointEventRepository } from '@shared/repositories/point-event.repository'
import LeaderboardClient from './leaderboard-client'

export const metadata = {
  title: 'Leaderboard | adno',
  description: 'Top contributors ranked by clarity review participation',
}

export default async function LeaderboardPage() {
  // Fetch initial data on server
  const [allTimeLeaders, weeklyLeaders, monthlyLeaders] = await Promise.all([
    pointEventRepository.getLeaderboard({ period: 'alltime', limit: 100 }),
    pointEventRepository.getLeaderboard({ period: 'week', limit: 100 }),
    pointEventRepository.getLeaderboard({ period: 'month', limit: 100 }),
  ])

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Leaderboard</h1>
        <p className="text-zinc-600">
          Top contributors ranked by clarity review participation and AI suggestion approvals.
        </p>
      </div>
      <Suspense fallback={<div>Loading...</div>}>
        <LeaderboardClient
          allTimeLeaders={allTimeLeaders}
          weeklyLeaders={weeklyLeaders}
          monthlyLeaders={monthlyLeaders}
        />
      </Suspense>
    </div>
  )
}
```

### 3.2 Create Leaderboard Client Component

**File:** `src/app/(app)/leaderboard/leaderboard-client.tsx` (NEW)

```tsx
'use client'

import { useState } from 'react'
import { Card } from '@/components/card'
import { TrophyIcon } from 'lucide-react'
import type { LeaderboardEntry } from '@shared/repositories/point-event.repository'

interface LeaderboardClientProps {
  allTimeLeaders: LeaderboardEntry[]
  weeklyLeaders: LeaderboardEntry[]
  monthlyLeaders: LeaderboardEntry[]
}

export default function LeaderboardClient({
  allTimeLeaders,
  weeklyLeaders,
  monthlyLeaders,
}: LeaderboardClientProps) {
  const [activeTab, setActiveTab] = useState<'alltime' | 'week' | 'month'>('alltime')

  const leaders =
    activeTab === 'alltime'
      ? allTimeLeaders
      : activeTab === 'week'
        ? weeklyLeaders
        : monthlyLeaders

  return (
    <div>
      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6 border-b border-zinc-200">
        <button
          onClick={() => setActiveTab('alltime')}
          className={`px-4 py-2 font-medium text-sm transition-colors ${
            activeTab === 'alltime'
              ? 'text-zinc-900 border-b-2 border-zinc-900'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          All Time
        </button>
        <button
          onClick={() => setActiveTab('month')}
          className={`px-4 py-2 font-medium text-sm transition-colors ${
            activeTab === 'month'
              ? 'text-zinc-900 border-b-2 border-zinc-900'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          This Month
        </button>
        <button
          onClick={() => setActiveTab('week')}
          className={`px-4 py-2 font-medium text-sm transition-colors ${
            activeTab === 'week'
              ? 'text-zinc-900 border-b-2 border-zinc-900'
              : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          This Week
        </button>
      </div>

      {/* Leaderboard */}
      {leaders.length === 0 ? (
        <p className="text-center text-zinc-600 py-12">
          No activity yet. Start reviewing to earn points!
        </p>
      ) : (
        <div className="space-y-2">
          {leaders.map((leader, index) => (
            <Card
              key={leader.userId}
              className="p-4 flex items-center justify-between hover:bg-zinc-50 transition-colors"
            >
              <div className="flex items-center gap-4">
                {/* Rank */}
                <div
                  className={`text-2xl font-bold w-10 text-right ${
                    index < 3 ? 'text-zinc-900' : 'text-zinc-400'
                  }`}
                >
                  {index + 1}
                </div>

                {/* Trophy for top 3 */}
                {index < 3 && (
                  <TrophyIcon
                    className={`h-6 w-6 ${
                      index === 0
                        ? 'text-yellow-500'
                        : index === 1
                          ? 'text-zinc-400'
                          : 'text-amber-700'
                    }`}
                  />
                )}

                {/* User info */}
                <div>
                  <p className="font-semibold text-zinc-900">
                    {leader.userName || leader.userEmail}
                  </p>
                  <p className="text-sm text-zinc-600">{leader.eventsCount} point events</p>
                </div>
              </div>

              {/* Points */}
              <div className="text-2xl font-bold text-zinc-900">{leader.totalPoints}</div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
```

### 3.3 Add Leaderboard Link to Navigation

**File:** `src/components/top-bar.tsx`

```tsx
import Link from 'next/link'
import { TrophyIcon } from 'lucide-react'

// Add to navigation:
<Link
  href="/leaderboard"
  className="flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 transition-colors"
>
  <TrophyIcon className="h-4 w-4" />
  <span>Leaderboard</span>
</Link>
```

---

## Phase 4: Review UX Enhancements (Week 4)

**Goal:** Show approval progress, point awards, and AI suggestion badges.

### 4.1 Update Field Section Component

**File:** `src/components/field-section.tsx`

```tsx
import { SparklesIcon } from 'lucide-react'
import type { ReviewCandidate } from '@shared/types'

interface FieldSectionProps {
  candidate: ReviewCandidate
  approvalThreshold: number
}

export function FieldSection({ candidate, approvalThreshold }: FieldSectionProps) {
  const isAiSuggestion = candidate.kind === 'AI_SUGGESTION'

  return (
    <div>
      {/* AI Suggestion Badge */}
      {isAiSuggestion && (
        <div className="mb-4 rounded-lg border border-purple-200 bg-purple-50 p-4">
          <div className="flex items-start gap-3">
            <SparklesIcon className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-purple-900 text-sm">AI-Suggested Improvement</p>
              <p className="text-purple-700 text-xs mt-1">
                This clarity improvement was generated by AI. Voting YES helps approve it for the
                team.
              </p>

              {/* Approval Progress Bar */}
              <div className="mt-3 flex items-center gap-2">
                <div className="flex-1 h-2 bg-purple-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-600 transition-all duration-300"
                    style={{
                      width: `${Math.min((candidate.approvalCount / approvalThreshold) * 100, 100)}%`,
                    }}
                  />
                </div>
                <span className="text-xs text-purple-700 font-medium whitespace-nowrap">
                  {candidate.approvalCount}/{approvalThreshold}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Existing field content */}
      <div>
        <h2 className="text-sm font-medium text-zinc-600 uppercase tracking-wide mb-2">
          {candidate.field}
        </h2>
        <div className="prose prose-sm">{candidate.activeFieldValue}</div>
      </div>
    </div>
  )
}
```

### 4.2 Add Points Toast Notification

**File:** `src/app/(app)/review/review-client.tsx`

```tsx
import { toast } from 'sonner'
import { SparklesIcon } from 'lucide-react'

// After successful vote:
if (result.data?.pointsAwarded && result.data.pointsAwarded > 0) {
  toast.success(`+${result.data.pointsAwarded} points`, {
    description: 'Great work! Keep reviewing.',
    icon: <SparklesIcon className="h-4 w-4" />,
  })
}
```

### 4.3 Fetch Approval Threshold in Review Page

**File:** `src/app/(app)/review/page.tsx`

```tsx
import { setupRepository } from '@shared/repositories/setup.repository'

export default async function ReviewPage() {
  const [candidate, settings] = await Promise.all([
    feedService.getNextCandidate(),
    setupRepository.getConfiguration(),
  ])

  const approvalThreshold = settings?.approvalThreshold ?? 3

  return <ReviewClient initialCandidate={candidate} approvalThreshold={approvalThreshold} />
}
```

---

## Phase 5: Settings UI for Leaderboard Config (Week 5)

**Goal:** Allow admins to adjust point values and approval threshold.

### 5.1 Create Leaderboard Settings Tab

**File:** `src/app/(app)/settings/tabs/leaderboard-tab.tsx` (NEW)

```tsx
'use client'

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { FieldBlock } from '@/components/shared/field-block'
import type { Settings } from '@prisma/client'
import { updateLeaderboardSettings } from '../actions'

interface LeaderboardTabProps {
  settings: Settings
}

export default function LeaderboardTab({ settings }: LeaderboardTabProps) {
  const [threshold, setThreshold] = useState(settings.approvalThreshold)
  const [suggestionPoints, setSuggestionPoints] = useState(settings.suggestionPoints)
  const [firstApprovalBonus, setFirstApprovalBonus] = useState(settings.firstApprovalBonus)
  const [clarityVotePoints, setClarityVotePoints] = useState(settings.clarityVotePoints)

  const { execute, status } = useAction(updateLeaderboardSettings, {
    onSuccess: () => {
      setTimeout(() => window.location.reload(), 1000)
    },
  })

  const hasChanges =
    threshold !== settings.approvalThreshold ||
    suggestionPoints !== settings.suggestionPoints ||
    firstApprovalBonus !== settings.firstApprovalBonus ||
    clarityVotePoints !== settings.clarityVotePoints

  const handleSave = () => {
    execute({
      approvalThreshold: threshold,
      suggestionPoints,
      firstApprovalBonus,
      clarityVotePoints,
    })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Leaderboard Configuration</CardTitle>
          <CardDescription>
            Adjust point values and approval thresholds for AI suggestions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FieldBlock
            id="approval-threshold"
            label="Approval Threshold"
            helpText="Number of YES votes required to approve an AI suggestion"
          >
            <Input
              id="approval-threshold"
              type="number"
              min="1"
              max="10"
              value={threshold}
              onChange={(e) => setThreshold(parseInt(e.target.value))}
            />
          </FieldBlock>

          <div className="border-t pt-4">
            <h3 className="text-sm font-medium mb-4">Point Values</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FieldBlock
                id="clarity-vote-points"
                label="Clarity Vote"
                helpText="Points for voting YES or NO on any candidate"
              >
                <Input
                  id="clarity-vote-points"
                  type="number"
                  min="0"
                  max="100"
                  value={clarityVotePoints}
                  onChange={(e) => setClarityVotePoints(parseInt(e.target.value))}
                />
              </FieldBlock>

              <FieldBlock
                id="suggestion-points"
                label="Suggestion Approved"
                helpText="Points awarded when an AI suggestion reaches consensus"
              >
                <Input
                  id="suggestion-points"
                  type="number"
                  min="0"
                  max="100"
                  value={suggestionPoints}
                  onChange={(e) => setSuggestionPoints(parseInt(e.target.value))}
                />
              </FieldBlock>

              <FieldBlock
                id="first-approval-bonus"
                label="First Approval Bonus"
                helpText="Extra points for being the first to approve a suggestion"
              >
                <Input
                  id="first-approval-bonus"
                  type="number"
                  min="0"
                  max="100"
                  value={firstApprovalBonus}
                  onChange={(e) => setFirstApprovalBonus(parseInt(e.target.value))}
                />
              </FieldBlock>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button onClick={handleSave} disabled={!hasChanges || status === 'executing'}>
              {status === 'executing' ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

### 5.2 Add Settings Action

**File:** `src/app/(app)/settings/actions.ts`

```typescript
import { z } from 'zod'
import { adminAction } from '@/lib/actions'
import { setupRepository } from '@shared/repositories/setup.repository'

const LeaderboardSettingsSchema = z.object({
  approvalThreshold: z.number().min(1).max(10),
  suggestionPoints: z.number().min(0).max(100),
  firstApprovalBonus: z.number().min(0).max(100),
  clarityVotePoints: z.number().min(0).max(100),
})

export const updateLeaderboardSettings = adminAction
  .schema(LeaderboardSettingsSchema)
  .action(async ({ parsedInput }) => {
    const settings = await setupRepository.getConfiguration()
    if (!settings) throw new Error('Settings not found')

    await prisma.settings.update({
      where: { id: settings.id },
      data: {
        approvalThreshold: parsedInput.approvalThreshold,
        suggestionPoints: parsedInput.suggestionPoints,
        firstApprovalBonus: parsedInput.firstApprovalBonus,
        clarityVotePoints: parsedInput.clarityVotePoints,
      },
    })

    return { success: true }
  })
```

### 5.3 Add Leaderboard Tab to Settings Page

**File:** `src/app/(app)/settings/page.tsx`

```tsx
import LeaderboardTab from './tabs/leaderboard-tab'

// Add to tab list
<TabsContent value="leaderboard">
  <LeaderboardTab settings={settings} />
</TabsContent>
```

---

## Success Metrics

### Technical Metrics

- Leaderboard query latency < 300ms (p95)
- Point award latency < 50ms (p95)
- Consensus job processing time < 5s per candidate
- Zero duplicate point events (idempotency working)

### Business Metrics

- 80%+ of AI suggestions reach approval threshold within 7 days
- 50%+ increase in daily active voters after rollout
- Top 10 users account for < 30% of total points (healthy distribution)

---

## Deployment Checklist

### Pre-Deployment

- [ ] Run tests (unit + integration)
- [ ] Load test consensus worker with 100+ pending suggestions
- [ ] Verify database indexes are optimal (`EXPLAIN ANALYZE`)
- [ ] Test point award idempotency with concurrent requests

### Deployment

- [ ] Deploy database schema changes (`npx prisma db push`)
- [ ] Deploy application code
- [ ] Start consensus worker process
- [ ] Verify workers are registering and claiming jobs
- [ ] Smoke test: Create AI suggestion, vote YES 3 times, verify approval

### Post-Deployment

- [ ] Monitor consensus job success rate (expect >99%)
- [ ] Monitor leaderboard query performance
- [ ] Check for any point reconciliation issues
- [ ] Announce leaderboard feature to team

---

## Maintenance

### Weekly

- Check for stale AI suggestions (>30 days pending)
- Review top 10 leaderboard for anomalies

### Monthly

- Analyze point distribution (Gini coefficient)
- Review and adjust point values if needed

---

## Future Enhancements

1. **Badges & Achievements**: "First Approval Master", "100 Votes Club"
2. **Team Leaderboards**: Department/squad-level competition
3. **Export Leaderboard**: CSV download for reporting
4. **User Profiles**: Individual stats page with point history graph
5. **Notification Preferences**: Email digest of weekly leaderboard position

---

**End of Roadmap**

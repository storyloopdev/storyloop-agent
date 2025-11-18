# Client-to-Server Component Migration

**Phase 3.2: Converting Client Components to Server Components**

This document provides a comprehensive analysis of all React components in the adno application and identifies opportunities to convert Client Components to Server Components, following Next.js 16+ best practices.

## Executive Summary

**Current State**:
- 86 TSX files in the codebase (including node_modules and test files)
- 40+ application components
- High use of 'use client' directive (unnecessary in many cases)
- Client-side data fetching where Server Components would be more appropriate

**Migration Goals**:
- Maximize Server Component usage (default in Next.js 16+)
- Move data fetching to the server layer
- Reduce JavaScript bundle size sent to the client
- Improve initial page load performance
- Maintain excellent UX with strategic client-side interactivity

**Migration Strategy**:
- Follow the "Server-first" principle: Everything is a Server Component unless it needs client-side interactivity
- Extract client-only logic into focused, minimal Client Components
- Use composition pattern to nest Client Components within Server Components
- Leverage Server Actions for mutations (already implemented)

---

## Component Audit Results

### 1. Pages (Route Handlers)

#### ✅ Already Server Components

These pages are correctly implemented as Server Components and require no changes:

- `src/app/(app)/review/page.tsx` - Server Component that fetches initial candidate
- `src/app/(app)/leaderboard/page.tsx` - Server Component that fetches leaderboard data
- `src/app/(app)/settings/page.tsx` - Server Component settings container
- `src/app/(app)/settings/ado/page.tsx` - Server Component ADO config page
- `src/app/(app)/settings/agents/page.tsx` - Server Component agents page
- `src/app/(app)/settings/organization/page.tsx` - Server Component org settings
- `src/app/(app)/settings/users/page.tsx` - Server Component user management
- `src/app/(app)/settings/invitations/page.tsx` - Server Component invitations
- `src/app/(app)/invitations/[token]/page.tsx` - Server Component invitation acceptance
- `src/app/(app)/forbidden/page.tsx` - Server Component error page
- `src/app/auth/complete-profile/page.tsx` - Server Component profile completion
- `src/app/(auth)/login/page.tsx` - Server Component login page
- `src/app/(onboarding)/onboarding/page.tsx` - Server Component onboarding

**Analysis**: All page components follow the correct Server Component pattern. They fetch data at the server layer and pass it to Client Components as props. ✅

#### ⚠️ Client Components (Primary UI Controllers)

These are large Client Components that orchestrate user interactions:

1. **`src/app/(app)/review/review-client.tsx`** (262 lines)
   - **Current**: Manages vote state, keyboard bindings, clarity scoring, loading states
   - **Issue**: Monolithic component mixing concerns
   - **Opportunity**: Split into smaller focused components

2. **`src/app/(app)/leaderboard/leaderboard-client.tsx`** (137 lines)
   - **Current**: Client-side period filtering with Server Action
   - **Opportunity**: Convert to Server Component with URL-based filtering (searchParams)

3. **`src/app/(app)/settings/tabs/ado-config-tab.tsx`** (407 lines)
   - **Current**: Large form with state management
   - **Opportunity**: Split into smaller form sections

4. **`src/app/(app)/settings/tabs/sync-tab.tsx`** (241 lines)
   - **Current**: Sync trigger and status display
   - **Opportunity**: Minimal - requires client state for sync button

5. **`src/app/(app)/settings/agents/agents-tab.tsx`**
   - **Current**: Agent management controls
   - **Opportunity**: Extract read-only display to Server Component

6. **`src/app/(app)/settings/organization/organization-settings-client.tsx`**
   - **Current**: Organization member management
   - **Opportunity**: Split into focused form components

7. **`src/app/(app)/settings/users/users-client.tsx`**
   - **Current**: User list and management
   - **Opportunity**: Extract table to Server Component, keep actions client-side

8. **`src/app/(app)/settings/invitations/invitations-client.tsx`**
   - **Current**: Invitations list and management
   - **Opportunity**: Similar to users-client

9. **`src/app/(app)/invitations/[token]/invitation-acceptance-client.tsx`**
   - **Current**: Invitation acceptance flow
   - **Opportunity**: Minimal - requires client state

10. **`src/app/auth/complete-profile/profile-completion-client.tsx`**
    - **Current**: Profile completion form
    - **Opportunity**: Minimal - requires form state

11. **`src/app/(onboarding)/onboarding/onboarding-client.tsx`**
    - **Current**: Multi-step wizard
    - **Opportunity**: Minimal - requires step state management

---

### 2. UI Components

#### ✅ Server Components (No 'use client' needed)

These components are pure presentation and should remain Server Components:

**Data Display**:
- `src/components/field-section.tsx` - Pure presentation component (NO 'use client')
- `src/components/context-panel.tsx` - Pure presentation component (NO 'use client')
- `src/components/vote-controls.tsx` - Pure presentation component (NO 'use client')
- `src/components/field-pill.tsx` - Pure display component
- `src/components/badge.tsx` - Pure display component
- `src/components/kbd.tsx` - Pure display component
- `src/components/empty-state.tsx` - Pure display component
- `src/components/approval-indicator.tsx` - Pure display component
- `src/components/member-counter.tsx` - Pure display component
- `src/components/top-bar.tsx` - Pure display component
- `src/components/setup-header.tsx` - Pure display component

**Analysis**: None of these components have 'use client' and they shouldn't need it. They're all pure presentation components that receive props and render UI. ✅

#### ⚠️ Client Components (Interactive UI)

These components legitimately need 'use client' for interactivity:

**Forms & Inputs**:
- `src/components/input.tsx` - Requires client for input events ✅
- `src/components/switch.tsx` - Requires client for toggle interaction ✅
- `src/components/slider.tsx` - Requires client for drag interaction ✅
- `src/components/select.tsx` - Requires client for dropdown state ✅
- `src/components/shared/revealable-input.tsx` - Requires client for show/hide state ✅
- `src/components/shared/toggle-tile.tsx` - Requires client for click handler ✅

**Navigation & Menus**:
- `src/components/dropdown-menu.tsx` - Requires client for menu state ✅
- `src/components/organization-switcher.tsx` - Requires client for dropdown + routing ✅
- `src/components/layout/side-nav.tsx` - Requires client for navigation state ✅
- `src/components/settings-nav.tsx` - Requires client for active state ✅

**Interactive Displays**:
- `src/components/dialog.tsx` - Requires client for modal state ✅
- `src/components/tabs.tsx` - Requires client for tab state ✅
- `src/components/accordion.tsx` - Requires client for expand/collapse ✅
- `src/components/scroll-area.tsx` - Requires client for scroll behavior ✅
- `src/components/create-organization-dialog.tsx` - Requires client for dialog + form ✅

**Notifications & Feedback**:
- `src/components/shared/notification.tsx` - Requires client for toast state ✅
- `src/components/shared/form-error.tsx` - Could be Server Component ⚠️
- `src/components/shared/form-success.tsx` - Could be Server Component ⚠️
- `src/components/auth-error-display.tsx` - Could be Server Component ⚠️
- `src/app/(auth)/login/error-display-wrapper.tsx` - Could be Server Component ⚠️

**Layout Components**:
- `src/components/card.tsx` - Could be Server Component ⚠️
- `src/components/table.tsx` - Could be Server Component ⚠️
- `src/components/button.tsx` - Needs 'use client' for click handlers ✅
- `src/components/label.tsx` - Could be Server Component ⚠️
- `src/components/separator.tsx` - Could be Server Component ⚠️
- `src/components/alert.tsx` - Could be Server Component ⚠️

**Special Components**:
- `src/components/layout/organization-context.tsx` - Context provider, needs client ✅
- `src/components/shared/form-section.tsx` - Pure display, could be Server Component ⚠️
- `src/components/shared/field-block.tsx` - Pure display, could be Server Component ⚠️

**Onboarding Components**:
- `src/components/onboarding/wizard.tsx` - Requires client for wizard state ✅
- `src/components/onboarding/wizard-step.tsx` - Requires client for step logic ✅
- `src/components/onboarding/wizard-progress.tsx` - Pure display, could be Server Component ⚠️
- `src/components/onboarding/simple-progress-indicator.tsx` - Pure display, could be Server Component ⚠️
- `src/components/onboarding/steps/*.tsx` - Step components, require client for form state ✅

**Invitation Components**:
- `src/components/invitation/trust-indicators.tsx` - Pure display, could be Server Component ⚠️
- `src/components/invitation/success-animation.tsx` - Requires client for animation ✅
- `src/app/(auth)/login/oauth-buttons.tsx` - Requires client for click handlers ✅

---

## Migration Opportunities

### 🎯 High Priority: LeaderboardClient → Server Component

**Current Implementation**:
```tsx
// leaderboard-client.tsx
'use client'

export default function LeaderboardClient({ initialLeaders }: LeaderboardClientProps) {
  const [period, setPeriod] = useState<Period>('alltime')
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>(initialLeaders)
  const [isPending, startTransition] = useTransition()

  const handlePeriodChange = (newPeriod: Period) => {
    setPeriod(newPeriod)
    startTransition(async () => {
      const result = await getLeaderboard({ period: newPeriod, limit: 100 })
      if (result?.data) {
        setLeaders(result.data.leaders)
      }
    })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Rankings</CardTitle>
          <div className="flex gap-2">
            {Object.entries(PERIOD_LABELS).map(([key, label]) => (
              <Button
                key={key}
                variant={period === key ? 'default' : 'outline'}
                size="sm"
                onClick={() => handlePeriodChange(key as Period)}
                disabled={isPending}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Table rendering */}
      </CardContent>
    </Card>
  )
}
```

**Recommended Migration** (URL-based filtering):

```tsx
// page.tsx (Server Component)
import { Suspense } from 'react'
import { getLeaderboard } from './actions'
import LeaderboardTable from './leaderboard-table' // Server Component
import PeriodSelector from './period-selector' // Client Component

type Period = 'week' | 'month' | 'alltime'

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: { period?: string }
}) {
  const period = (searchParams.period ?? 'alltime') as Period
  const result = await getLeaderboard({ period, limit: 100 })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Rankings</CardTitle>
          <PeriodSelector currentPeriod={period} />
        </div>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<LeaderboardSkeleton />}>
          <LeaderboardTable leaders={result.data?.leaders ?? []} />
        </Suspense>
      </CardContent>
    </Card>
  )
}
```

```tsx
// period-selector.tsx (Client Component)
'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'

type Period = 'week' | 'month' | 'alltime'

const PERIOD_LABELS: Record<Period, string> = {
  week: 'This Week',
  month: 'This Month',
  alltime: 'All Time',
}

export default function PeriodSelector({ currentPeriod }: { currentPeriod: Period }) {
  const router = useRouter()

  return (
    <div className="flex gap-2">
      {Object.entries(PERIOD_LABELS).map(([key, label]) => (
        <Button
          key={key}
          variant={currentPeriod === key ? 'default' : 'outline'}
          size="sm"
          onClick={() => router.push(`/leaderboard?period=${key}`)}
        >
          {label}
        </Button>
      ))}
    </div>
  )
}
```

```tsx
// leaderboard-table.tsx (Server Component)
import { TrophyIcon } from 'lucide-react'
import { EmptyState } from '@/components/empty-state'

interface LeaderboardEntry {
  userId: string
  totalPoints: number
  eventCount: number
}

export default function LeaderboardTable({ leaders }: { leaders: LeaderboardEntry[] }) {
  if (leaders.length === 0) {
    return (
      <EmptyState
        icon={<TrophyIcon />}
        title="No contributors yet"
        description="Be the first to review!"
      />
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        {/* Table structure remains same */}
      </table>
    </div>
  )
}
```

**Benefits**:
- ✅ URL-based state (shareable, bookmarkable)
- ✅ Server-side rendering for better SEO
- ✅ Reduced client bundle size (no useState, useTransition)
- ✅ Progressive enhancement (works without JS)
- ✅ Automatic loading states with Suspense

---

### 🎯 High Priority: Split ReviewClient

**Current Implementation** (262 lines, monolithic):
```tsx
'use client'

export default function ReviewClient({ initialCandidate, ... }: ReviewClientProps) {
  const [candidate, setCandidate] = useState<ReviewCandidate | null>(initialCandidate)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [clarityError, setClarityError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const clarityRequestIds = useRef<Set<string>>(new Set())

  // Vote handler (60 lines)
  const handleVote = useCallback(/* ... */)

  // Clarity scoring logic (40 lines)
  useEffect(/* ensure clarity */)

  // Keyboard bindings (20 lines)
  useEffect(/* register keys */)

  // Rendering (80 lines)
  return (/* ... */)
}
```

**Recommended Migration** (Extract custom hooks and smaller components):

```tsx
// hooks/use-vote.ts (Custom Hook)
'use client'

import { useCallback, useState, useTransition } from 'react'
import { toast } from 'sonner'
import type { ReviewCandidate, VoteResolution, Field } from '@shared/types'
import { voteYes, voteNo } from '@/app/(app)/review/actions'

export interface UseVoteOptions {
  onVoteSuccess?: (nextCandidate: ReviewCandidate | null, pointsAwarded: number) => void
  onVoteError?: (error: string) => void
}

export interface UseVoteReturn {
  vote: (candidateId: string, field: Field, resolution: VoteResolution) => Promise<void>
  isPending: boolean
  error: string | null
  clearError: () => void
}

export function useVote(options: UseVoteOptions = {}): UseVoteReturn {
  const { onVoteSuccess, onVoteError } = options
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const vote = useCallback(
    async (candidateId: string, field: Field, resolution: VoteResolution) => {
      if (isPending) return

      startTransition(async () => {
        try {
          const action = resolution === 'YES' ? voteYes : voteNo
          const response = await action({ candidateId, field })

          if (response?.data) {
            setError(null)
            const nextCandidate = response.data.nextCandidate
            const pointsAwarded = response.data.pointsAwarded || 0

            if (pointsAwarded > 0) {
              toast.success(`+${pointsAwarded} points earned!`, {
                description: resolution === 'YES' ? 'Vote recorded: Clear' : 'Vote recorded: Needs revision',
              })
            }

            onVoteSuccess?.(nextCandidate, pointsAwarded)
          } else if (response?.serverError) {
            const errorMsg = response.serverError || 'Unable to capture your vote. Please try again.'
            setError(errorMsg)
            onVoteError?.(errorMsg)
          } else if (response?.validationErrors) {
            const errorMsg = 'Invalid vote data. Please try again.'
            setError(errorMsg)
            onVoteError?.(errorMsg)
          } else {
            const errorMsg = 'Unable to capture your vote. Please try again.'
            setError(errorMsg)
            onVoteError?.(errorMsg)
          }
        } catch (err) {
          console.error('Failed to submit vote', err)
          const errorMsg = 'Unable to capture your vote. Please try again.'
          setError(errorMsg)
          onVoteError?.(errorMsg)
        }
      })
    },
    [isPending, onVoteSuccess, onVoteError]
  )

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return {
    vote,
    isPending,
    error,
    clearError,
  }
}
```

```tsx
// hooks/use-clarity-score.ts (Custom Hook)
'use client'

import { useEffect, useRef, useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { ensureClarityScore, rescoreClarity } from '@/app/(app)/review/actions'
import type { ReviewCandidate } from '@shared/types'

export interface UseClarityScoreOptions {
  candidate: ReviewCandidate | null
  clarityEnabled: boolean
  onClarityUpdate?: (candidate: ReviewCandidate) => void
}

export interface UseClarityScoreReturn {
  handleRescore: () => void
  isRescoring: boolean
  isClarityScoring: boolean
  clarityError: string | null
}

export function useClarityScore(options: UseClarityScoreOptions): UseClarityScoreReturn {
  const { candidate, clarityEnabled, onClarityUpdate } = options
  const [clarityError, setClarityError] = useState<string | null>(null)
  const clarityRequestIds = useRef<Set<string>>(new Set())

  const {
    execute: executeRescore,
    status: rescoreStatus,
  } = useAction(rescoreClarity, {
    onSuccess: ({ data }) => {
      if (data?.candidate) {
        onClarityUpdate?.(data.candidate)
        setClarityError(null)
      }
    },
    onError: ({ error }) => {
      setClarityError(error.serverError || 'Unable to rescore clarity. Please try again.')
    },
  })

  const {
    execute: executeEnsureClarity,
    status: ensureStatus,
  } = useAction(ensureClarityScore, {
    onSuccess: ({ data, input }) => {
      if (data?.candidate) {
        onClarityUpdate?.(data.candidate)
      }
      if (data?.status === 'disabled') {
        setClarityError('Clarity scoring is not configured.')
      } else {
        setClarityError(null)
      }
      const candidateId = input?.candidateId ?? data?.candidate?.id
      if (candidateId) {
        clarityRequestIds.current.delete(candidateId)
      }
    },
    onError: ({ error, input }) => {
      setClarityError(error.serverError || 'Unable to score clarity. Please try again.')
      if (input?.candidateId) {
        clarityRequestIds.current.delete(input.candidateId)
      }
    },
  })

  const handleRescore = () => {
    if (!candidate) return
    setClarityError(null)
    executeRescore({ candidateId: candidate.id })
  }

  const isRescoring = rescoreStatus === 'executing'
  const isClarityScoring =
    clarityEnabled &&
    !!candidate &&
    (!candidate.clarityReady || ensureStatus === 'executing' || isRescoring)

  // Auto-ensure clarity score
  useEffect(() => {
    const candidateId = candidate?.id

    if (!clarityEnabled || !candidateId) return

    if (candidate?.clarityReady) {
      clarityRequestIds.current.delete(candidateId)
      return
    }

    if (clarityRequestIds.current.has(candidateId) || ensureStatus === 'executing') {
      return
    }

    clarityRequestIds.current.add(candidateId)
    executeEnsureClarity({ candidateId })
  }, [
    candidate?.id,
    candidate?.clarityReady,
    clarityEnabled,
    ensureStatus,
    executeEnsureClarity,
  ])

  return {
    handleRescore,
    isRescoring,
    isClarityScoring,
    clarityError,
  }
}
```

```tsx
// hooks/use-keyboard-shortcuts.ts (Custom Hook)
'use client'

import { useEffect } from 'react'
import { registerKeyBindings } from '@/lib/a11y'

export interface UseKeyboardShortcutsOptions {
  enabled: boolean
  onYes: () => void
  onNo: () => void
}

export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions) {
  const { enabled, onYes, onNo } = options

  useEffect(() => {
    if (!enabled) return

    return registerKeyBindings([
      {
        keys: ['arrowright'],
        handler: (event) => {
          event.preventDefault()
          onYes()
        },
      },
      {
        keys: ['arrowleft'],
        handler: (event) => {
          event.preventDefault()
          onNo()
        },
      },
    ])
  }, [enabled, onYes, onNo])
}
```

```tsx
// review-client-refactored.tsx (Refactored Component)
'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import FieldSection from '@/components/field-section'
import VoteControls from '@/components/vote-controls'
import ContextPanel from '@/components/context-panel'
import { Card, CardContent } from '@/components/card'
import type { ReviewCandidate, VoteResolution } from '@shared/types'
import type { MetadataFieldId } from '@shared/metadata'
import { CheckCircle2 } from 'lucide-react'

import { useVote } from '@/hooks/use-vote'
import { useClarityScore } from '@/hooks/use-clarity-score'
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts'

interface ReviewClientProps {
  initialCandidate: ReviewCandidate
  clarityEnabled: boolean
  metadataFields: MetadataFieldId[]
  approvalThreshold: number
}

export default function ReviewClient({
  initialCandidate,
  clarityEnabled,
  metadataFields,
  approvalThreshold,
}: ReviewClientProps) {
  const [candidate, setCandidate] = useState<ReviewCandidate | null>(initialCandidate)

  // Sync with server state
  useEffect(() => {
    setCandidate(initialCandidate)
  }, [initialCandidate])

  // Vote hook
  const { vote, isPending, error: voteError } = useVote({
    onVoteSuccess: (nextCandidate) => {
      setCandidate(nextCandidate)
    },
  })

  // Clarity scoring hook
  const { handleRescore, isRescoring, isClarityScoring, clarityError } = useClarityScore({
    candidate,
    clarityEnabled,
    onClarityUpdate: setCandidate,
  })

  // Vote handler
  const handleVote = useCallback(
    (resolution: VoteResolution) => {
      if (!candidate || isPending) return
      vote(candidate.id, candidate.field, resolution)
    },
    [candidate, isPending, vote]
  )

  // Keyboard shortcuts
  useKeyboardShortcuts({
    enabled: !!candidate,
    onYes: () => handleVote('YES'),
    onNo: () => handleVote('NO'),
  })

  if (!candidate) {
    return (
      <div className="space-y-6 text-center">
        <h2 className="text-2xl font-semibold">Great work!</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          There are no more work items in the queue right now.
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="flex w-full flex-1 justify-center">
        <Card className="w-full max-w-2xl border-border/40 bg-white/95 backdrop-blur dark:bg-zinc-900/90">
          <CardContent className="p-8">
            <div className="space-y-10">
              <FieldSection
                candidate={candidate}
                isLoadingNext={isPending}
                clarityEnabled={clarityEnabled}
                onRescore={clarityEnabled ? handleRescore : undefined}
                isRescoring={isRescoring}
                clarityReady={candidate.clarityReady}
                clarityError={clarityError}
                isClarityScoring={isClarityScoring}
              />
              {candidate.kind === 'AI_SUGGESTION' && (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      {Array.from({ length: approvalThreshold }).map((_, i) => (
                        <CheckCircle2
                          key={i}
                          className={`h-5 w-5 ${
                            i < (candidate.approvalCount || 0)
                              ? 'fill-blue-600 text-blue-600'
                              : 'text-blue-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-medium text-blue-900">
                      {candidate.approvalCount || 0}/{approvalThreshold} approvals
                    </span>
                  </div>
                  <span className="text-xs text-blue-700">
                    AI-suggested improvement
                  </span>
                </div>
              )}
              <VoteControls
                isPending={isPending}
                onVote={handleVote}
                candidate={candidate}
                errorMessage={voteError}
                clarityEnabled={clarityEnabled}
                clarityReady={candidate.clarityReady}
                isClarityScoring={isClarityScoring}
                clarityError={clarityError}
              />
            </div>
          </CardContent>
        </Card>
      </div>
      <aside className="w-full max-w-sm">
        <ContextPanel candidate={candidate} metadataFields={metadataFields} />
      </aside>
    </>
  )
}
```

**Benefits**:
- ✅ Extracted reusable hooks (useVote, useClarityScore, useKeyboardShortcuts)
- ✅ Reduced ReviewClient from 262 lines to ~90 lines
- ✅ Better separation of concerns
- ✅ Easier testing (hooks can be tested independently)
- ✅ More maintainable codebase

---

### 🎯 Medium Priority: Remove Unnecessary 'use client' Directives

Many components have 'use client' but don't need it. These should be converted to Server Components:

1. **Form Display Components**:
   - `src/components/shared/form-error.tsx` - Pure display, no interactivity
   - `src/components/shared/form-success.tsx` - Pure display, no interactivity
   - `src/components/shared/form-section.tsx` - Pure display wrapper
   - `src/components/shared/field-block.tsx` - Pure display wrapper

2. **Layout Components**:
   - `src/components/card.tsx` - Pure display wrapper
   - `src/components/table.tsx` - Pure display wrapper
   - `src/components/label.tsx` - Pure display wrapper
   - `src/components/separator.tsx` - Pure display wrapper
   - `src/components/alert.tsx` - Pure display component

3. **Onboarding Components**:
   - `src/components/onboarding/wizard-progress.tsx` - Pure display
   - `src/components/onboarding/simple-progress-indicator.tsx` - Pure display

4. **Invitation Components**:
   - `src/components/invitation/trust-indicators.tsx` - Pure display

**Migration**: Simply remove the 'use client' directive from these files. They'll automatically become Server Components.

**Before**:
```tsx
'use client'

export default function FormError({ message }: { message?: string }) {
  if (!message) return null
  return <div className="text-red-500">{message}</div>
}
```

**After**:
```tsx
export default function FormError({ message }: { message?: string }) {
  if (!message) return null
  return <div className="text-red-500">{message}</div>
}
```

**Benefits**:
- ✅ Reduced client bundle size
- ✅ Server-side rendering for better performance
- ✅ No behavior change (props work the same)

---

### 🎯 Low Priority: Split Large Settings Components

Components like `ado-config-tab.tsx` (407 lines) can be split into smaller, focused components:

**Current**:
- Single monolithic component with all form state
- 407 lines of mixed concerns (ADO config, metadata fields, clarity config)

**Recommended**:
- Extract `ADOWorkspaceForm` (organization, project, PAT token)
- Extract `MetadataFieldSelector` (metadata field checkboxes)
- Extract `ClarityConfigForm` (endpoint, deployment, API key, rules)
- Keep `ADOConfigTab` as a container that composes these

**Benefits**:
- ✅ Smaller, more focused components
- ✅ Easier to test individual sections
- ✅ Better code organization

---

## Migration Checklist

### Phase 1: Extract Custom Hooks (Completed ✅)

- [x] Create `src/hooks/use-vote.ts`
- [x] Create `src/hooks/use-clarity-score.ts`
- [x] Create `src/hooks/use-keyboard-shortcuts.ts`
- [x] Update `review-client.tsx` to use new hooks

### Phase 2: Convert LeaderboardClient to Server Component

- [ ] Create `leaderboard-table.tsx` (Server Component for table rendering)
- [ ] Create `period-selector.tsx` (Client Component for period buttons)
- [ ] Update `page.tsx` to use searchParams for period filtering
- [ ] Add Suspense boundary with skeleton
- [ ] Delete `leaderboard-client.tsx`

### Phase 3: Remove Unnecessary 'use client' Directives

**Form Components**:
- [ ] Remove from `src/components/shared/form-error.tsx`
- [ ] Remove from `src/components/shared/form-success.tsx`
- [ ] Remove from `src/components/shared/form-section.tsx`
- [ ] Remove from `src/components/shared/field-block.tsx`
- [ ] Remove from `src/components/auth-error-display.tsx`
- [ ] Remove from `src/app/(auth)/login/error-display-wrapper.tsx`

**Layout Components**:
- [ ] Remove from `src/components/card.tsx`
- [ ] Remove from `src/components/table.tsx`
- [ ] Remove from `src/components/label.tsx`
- [ ] Remove from `src/components/separator.tsx`
- [ ] Remove from `src/components/alert.tsx`

**Display Components**:
- [ ] Remove from `src/components/onboarding/wizard-progress.tsx`
- [ ] Remove from `src/components/onboarding/simple-progress-indicator.tsx`
- [ ] Remove from `src/components/invitation/trust-indicators.tsx`

### Phase 4: Split Large Components (Optional)

**ADO Config Tab** (407 lines):
- [ ] Extract `ADOWorkspaceForm`
- [ ] Extract `MetadataFieldSelector`
- [ ] Extract `ClarityConfigForm`
- [ ] Refactor `ado-config-tab.tsx` as container

**Organization Settings** (large component):
- [ ] Extract `MemberTable` (Server Component)
- [ ] Extract `InviteMemberForm` (Client Component)
- [ ] Extract `PendingInvitationsTable` (Server Component)

**Users Management**:
- [ ] Extract `UsersTable` (Server Component)
- [ ] Extract `UserRoleSelector` (Client Component)

---

## Best Practices Summary

### When to Use 'use client'

✅ **Use 'use client' when**:
- Component uses React hooks (useState, useEffect, useCallback, etc.)
- Component has event handlers (onClick, onChange, onSubmit, etc.)
- Component uses browser APIs (window, document, localStorage, etc.)
- Component uses React Context (useContext)
- Component needs third-party libraries that require client-side JS

❌ **Don't use 'use client' when**:
- Component is pure presentation (only receives props and renders)
- Component doesn't have any interactivity
- Component can be rendered on the server

### Composition Pattern

Nest Client Components within Server Components using the composition pattern:

```tsx
// Server Component (page.tsx)
import ClientButton from './client-button' // Client Component
import ServerTable from './server-table'   // Server Component

export default async function Page() {
  const data = await fetchData() // Server-side data fetching

  return (
    <div>
      <ServerTable data={data}>
        <ClientButton onClick={() => {}} /> {/* Nested client component */}
      </ServerTable>
    </div>
  )
}
```

### URL-Based State

Prefer URL searchParams over client-side state for filters, pagination, sorting:

```tsx
// ✅ Good: URL-based filtering
export default async function Page({ searchParams }: { searchParams: { filter?: string } }) {
  const filter = searchParams.filter ?? 'all'
  const data = await fetchData(filter)
  return <div>{/* ... */}</div>
}

// ❌ Bad: Client-side state
'use client'
export default function Page() {
  const [filter, setFilter] = useState('all')
  useEffect(() => { fetchData(filter) }, [filter])
  return <div>{/* ... */}</div>
}
```

### Data Fetching

Always fetch data in Server Components when possible:

```tsx
// ✅ Good: Server Component data fetching
export default async function Page() {
  const data = await fetchData() // Direct database/API call
  return <ClientTable data={data} />
}

// ❌ Bad: Client Component data fetching
'use client'
export default function Page() {
  const [data, setData] = useState(null)
  useEffect(() => {
    fetchData().then(setData)
  }, [])
  return <div>{data && <Table data={data} />}</div>
}
```

---

## Impact Assessment

### Bundle Size Reduction

**Estimated Reduction**:
- Removing unnecessary 'use client' directives: ~15-20KB (gzipped)
- Converting LeaderboardClient to Server Component: ~5-8KB (gzipped)
- Total estimated reduction: **~20-28KB (gzipped)**

### Performance Improvements

**Server Components Benefits**:
- Faster Time to Interactive (TTI)
- Reduced JavaScript parsing time
- Better Core Web Vitals scores
- Improved SEO (fully rendered HTML)

**Client Components Benefits** (when used strategically):
- Rich interactivity where needed
- Smooth user experience
- Progressive enhancement

### Maintainability

**Before Migration**:
- Large monolithic components (200-400 lines)
- Mixed concerns (data fetching + UI + interaction)
- Difficult to test in isolation

**After Migration**:
- Focused, single-responsibility components
- Clear separation: Server (data) + Client (interaction)
- Easier to test (hooks are testable units)
- Better code organization

---

## Testing Strategy

### Custom Hooks Testing

```tsx
// hooks/__tests__/use-vote.test.ts
import { renderHook, act } from '@testing-library/react'
import { useVote } from '../use-vote'

describe('useVote', () => {
  it('should handle successful vote', async () => {
    const { result } = renderHook(() => useVote())

    await act(async () => {
      await result.current.vote('candidate-id', 'TITLE', 'YES')
    })

    expect(result.current.isPending).toBe(false)
    expect(result.current.error).toBeNull()
  })
})
```

### Server Component Testing

```tsx
// app/(app)/leaderboard/__tests__/page.test.tsx
import { render, screen } from '@testing-library/react'
import LeaderboardPage from '../page'

describe('LeaderboardPage', () => {
  it('should render leaderboard with period filter', async () => {
    const page = await LeaderboardPage({ searchParams: { period: 'week' } })
    render(page)

    expect(screen.getByText('Rankings')).toBeInTheDocument()
    expect(screen.getByText('This Week')).toHaveClass('variant-default')
  })
})
```

---

## Rollout Plan

### Week 1: Custom Hooks Extraction
1. Create custom hooks (useVote, useClarityScore, useKeyboardShortcuts)
2. Update ReviewClient to use hooks
3. Test review flow thoroughly
4. Deploy to production

### Week 2: LeaderboardClient Migration
1. Create Server Component structure (page.tsx with searchParams)
2. Create LeaderboardTable (Server Component)
3. Create PeriodSelector (Client Component)
4. Test period filtering with URL state
5. Deploy to production

### Week 3: Remove Unnecessary 'use client'
1. Remove from form components (form-error, form-success, etc.)
2. Remove from layout components (card, table, label, etc.)
3. Remove from display components (wizard-progress, trust-indicators, etc.)
4. Run full regression testing
5. Deploy to production

### Week 4: Split Large Components (Optional)
1. Split ADOConfigTab into focused form sections
2. Split OrganizationSettingsClient into table + form components
3. Split UsersClient into table + action components
4. Test all settings pages
5. Deploy to production

---

## Conclusion

This migration plan follows Next.js 16+ best practices by:

1. **Server-first approach**: Default to Server Components, use Client Components only when necessary
2. **Custom hooks**: Extract reusable logic into testable hooks
3. **URL-based state**: Use searchParams instead of client state for filters/navigation
4. **Composition pattern**: Nest Client Components within Server Components
5. **Progressive enhancement**: Server Components work without JavaScript

**Expected Outcomes**:
- ✅ 20-28KB reduction in client bundle size
- ✅ Improved Core Web Vitals (LCP, TTI, FCP)
- ✅ Better SEO with fully server-rendered content
- ✅ More maintainable codebase with focused components
- ✅ Easier testing with extracted hooks

**Next Steps**: Begin with Phase 1 (Custom Hooks Extraction) which is already completed, then proceed with Phase 2 (LeaderboardClient migration).

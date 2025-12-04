# adno Analytics Design Document

## Executive Summary

This document outlines a comprehensive analytics strategy for adno, designed to provide workspace owners and admins with actionable insights that drive:

1. **User Engagement** - Understanding and improving platform utilization
2. **Quality Improvement** - Measuring and tracking work item quality over time
3. **Organizational Learning** - Building collective intelligence from crowdsourced feedback
4. **Educational Guidance** - Teaching users to write better requirements through data-driven feedback

The strategy is informed by deep analysis of Linear, Jira, and GitHub's analytics approaches, combined with research on requirements quality measurement and Tinybird as the analytics infrastructure.

---

## Current Implementation (v1)

> **Note**: This section documents what is currently built. Everything below "Roadmap" represents future vision.

### Route Structure

```
/analytics              → Workspace dashboard (main metrics, charts)
/analytics/me           → Personal stats (streaks, achievements)
/analytics/insights     → Quality insights (pattern detection)
```

### UI Architecture

**Linear-Inspired Right Sidebar**
- 18rem width, right-docked
- Quick stats panel (Reviews count, Acceptance rate with trend indicator)
- Date range selector (SegmentedControl: 7D/14D/30D/90D)
- Keyboard shortcut hints on hover

**Navigation**
- Flat structure (no nested groups)
- Items: Workspace, My Stats, Insights
- URL-based date range state (`?range=30D`)

### Data Architecture

**Tinybird** (analytics queries):
- `analytics_summary` - High-level metrics
- `quality_trend` - Daily acceptance rates
- `field_breakdown` - Metrics by field type (Title/Description/AC)
- `user_engagement` - Reviewer activity
- `daily_active_reviewers` - DAR tracking

**Supabase** (state):
- Streaks and achievements
- Quality patterns table
- User stats

### Key Components

| Component | Location | Purpose |
|-----------|----------|---------|
| `AnalyticsSidebar` | `analytics/_components/` | Linear-inspired navigation sidebar |
| `SummaryCards` | `analytics/_components/` | Key metric cards with variants |
| `QualityTrendChart` | `analytics/_components/` | Acceptance rate over time |
| `FieldBreakdownChart` | `analytics/_components/` | Metrics by field type |
| `StreakDisplay` | `analytics/_components/` | User streak visualization |
| `AchievementsGrid` | `analytics/_components/` | Achievement badges |
| `InsightsClient` | `analytics/insights/_components/` | Quality pattern detection |

### Hooks (SWR-based)

```typescript
useAnalyticsSummary({ dateRange })  // Summary metrics
useQualityTrend({ dateRange })       // Trend data
useFieldBreakdown({ dateRange })     // Field-type breakdown
useUserEngagement({ dateRange })     // Engagement metrics
useDailyActiveReviewers({ dateRange }) // DAR
useAchievements()                    // User achievements
```

### Design Patterns

- **Error States**: `InfoBox variant="muted"` with inline retry link
- **Empty States**: Neutral messaging without negative language
- **Loading**: Skeleton states with "—" placeholders
- **Typography**: Uses `Text` component variants (`help`, `micro`, `strong`)

---

# Roadmap

> **Everything below this line represents future vision.** Implementation details may change as we build these features.

---

## Part 1: Understanding the Current System

### Existing Data Assets

adno already captures rich data that forms the foundation for analytics:

| Table | Key Fields | Analytics Potential |
|-------|------------|---------------------|
| `candidates` | status, field, kind, suggestion_score, approval_count, view_count, created_at | Quality distribution, field-type analysis, suggestion effectiveness |
| `votes` | resolution (YES/NO), reviewer_id, created_at | Acceptance rates, reviewer patterns, velocity |
| `review_actions` | resolution, suggestion_score, suggestion_report, recorded_at | Immutable audit trail, quality trend analysis |
| `point_events` | event_type, point_value, awarded_at | Gamification metrics, engagement tracking |
| `review_comments` | content, dynamic_field_id, vote_id | Qualitative feedback, rejection reasons |
| `sync_runs` | fetched, imported, updated, skipped, duration_ms | Integration health, backlog growth |
| `agents` | jobs_processed, jobs_succeeded, jobs_failed, avg_processing_ms | AI performance metrics |

### Current Gaps

1. **No time-based metrics** - Missing: time-to-first-review, time-to-resolution
2. **No field-specific aggregations** - Data exists but not visualized by field type
3. **No quality trend analysis** - Suggestion scores captured but no trend visualization
4. **No reviewer performance dashboard** - Leaderboard shows points only
5. **No organizational learning system** - Rejection patterns not analyzed for guidance
6. **No predictive capabilities** - No ML-based quality prediction

---

## Part 2: Analytics Philosophy

### Inspired by Linear's Approach

Linear's philosophy resonates with adno's purpose:

> "Measure progress with actual work... The clearest way to see whether something is complete is to show the diff."

For adno, this translates to:
- **Measure quality improvement**, not just vote volume
- **Track actual outcomes** (work items that improved after feedback)
- **Avoid vanity metrics** (total votes is less meaningful than acceptance rate trends)

### Key Principles

1. **Opinionated, Not Overwhelming** - Fewer, better metrics that drive behavior change
2. **Automatic, Not Manual** - Insights auto-generate without configuration
3. **Context-Aware** - Show relevant metrics where users work (during review, not separate page)
4. **Predictive, Not Just Descriptive** - Forecast completion, flag quality risks
5. **Educational** - Use analytics to teach better requirements writing

---

## Part 3: Core Analytics Framework

### 3.1 Velocity Metrics (How Fast)

Inspired by Jira's velocity charts and GitHub's cycle time metrics.

| Metric | Definition | Data Source | Visualization |
|--------|------------|-------------|---------------|
| **Review Velocity** | Reviews completed per day/week | `votes.created_at` | Line chart with trend |
| **Time to First Review** | Candidate creation → first vote | `candidates.created_at` → `votes.created_at` | Distribution histogram |
| **Time to Resolution** | Creation → status change | `candidates.created_at` → status update | Control chart with percentiles |
| **Backlog Burndown** | Remaining PENDING candidates over time | Daily snapshot of `candidates.status` | Burndown chart |
| **Throughput Rate** | Inflow (sync) vs. outflow (resolved) | `sync_runs` + status changes | Dual-axis chart |

### 3.2 Quality Metrics (How Good)

Inspired by GitHub's Copilot acceptance rates and requirements quality research.

| Metric | Definition | Data Source | Visualization |
|--------|------------|-------------|---------------|
| **Acceptance Rate** | % of votes that are YES | `votes.resolution` | Gauge + trend line |
| **Field Quality Distribution** | Acceptance rate by field type (Title/Description/AC) | `votes` + `candidates.field` | Stacked bar chart |
| **Suggestion Effectiveness** | % of AI suggestions accepted | `candidates.kind` + `votes.resolution` | Pie chart + trend |
| **Revision Rate** | % of items needing revision | `candidates.status = NEEDS_REVISION` | Trend line |
| **Quality Score Correlation** | Suggestion score vs. vote outcome | `review_actions.suggestion_score` + `resolution` | Scatter plot |

### 3.3 Engagement Metrics (Who's Participating)

Inspired by GitHub Copilot's adoption/engagement framework.

| Metric | Definition | Data Source | Visualization |
|--------|------------|-------------|---------------|
| **Daily Active Reviewers (DAR)** | Unique reviewers per day | `votes.reviewer_id` by day | Line chart |
| **Reviewer Coverage** | % of workspace members who reviewed | `votes` / `workspace_members` | Percentage gauge |
| **Session Intensity** | Reviews per active session | `votes` clustered by time gaps | Distribution |
| **Engagement Trend** | DAR trend over time | Time series of DAR | Sparkline |
| **Reviewer Distribution** | Review count by person | `votes.reviewer_id` grouped | Bar chart |

### 3.4 Health Metrics (Is It Working)

Inspired by Jira's cumulative flow and GitHub Actions metrics.

| Metric | Definition | Data Source | Visualization |
|--------|------------|-------------|---------------|
| **Pipeline Status** | Distribution across statuses | `candidates.status` counts | Pie/donut chart |
| **Cumulative Flow** | Status distribution over time | Daily status snapshots | Area chart (CFD) |
| **Sync Health** | Success rate, item counts | `sync_runs` | Status indicator + trend |
| **Agent Performance** | Success rate, avg processing time | `agents` table | Health cards |
| **Stale Items** | PENDING candidates > threshold age | `candidates.created_at` | Alert count + list |

---

## Part 4: Quality Intelligence System

This is the most innovative aspect - building organizational learning from crowdsourced feedback.

### 4.1 The Learning Loop

```
           ┌─────────────────────────────────────────────┐
           │                                             │
           ▼                                             │
┌──────────────────┐    ┌──────────────────┐    ┌───────┴────────┐
│  Vote Captured   │───▶│ Pattern Analysis │───▶│  Knowledge Base │
│  (YES/NO + data) │    │  (ML clustering) │    │  (Best/Worst    │
└──────────────────┘    └──────────────────┘    │   patterns)     │
                                                 └───────┬────────┘
                                                         │
           ┌─────────────────────────────────────────────┘
           │
           ▼
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│  Real-Time       │◀───│  Guidance        │◀───│  Style Guide     │
│  Quality Hints   │    │  Generation      │    │  Synthesis       │
└──────────────────┘    └──────────────────┘    └──────────────────┘
```

### 4.2 Pattern Recognition

**What We Learn From NO Votes:**

Track and categorize rejection patterns:

```typescript
interface RejectionPattern {
  pattern_id: string
  pattern_type: 'VAGUE_LANGUAGE' | 'MISSING_AC' | 'TOO_BROAD' | 'UNTESTABLE' | 'IMPLEMENTATION_DETAIL' | 'OTHER'
  frequency: number
  example_candidates: string[]
  field_type_distribution: Record<FieldType, number>
  suggestion_text: string  // Generated guidance
  created_at: Date
  updated_at: Date
}
```

**Detection Methods:**

1. **NLP Analysis of Rejected Items**
   - Vague language detection (words like "soon", "fast", "many")
   - Readability scoring (Flesch-Kincaid)
   - Missing acceptance criteria patterns
   - Implementation-specific language detection

2. **Comment Analysis**
   - Cluster review_comments by semantic similarity
   - Extract common themes from rejection feedback
   - Link comments to specific quality issues

3. **Comparative Analysis**
   - What distinguishes YES items from NO items?
   - Feature extraction: length, structure, keywords, field type
   - ML classification of quality predictors

### 4.3 Organizational Style Guide Generation

The system automatically generates a workspace-specific style guide:

```typescript
interface WorkspaceStyleGuide {
  workspace_id: string

  // Generated from accepted patterns
  best_practices: {
    title_patterns: string[]           // "Titles that get approved often start with action verbs..."
    description_patterns: string[]     // "Effective descriptions include context, problem, and impact..."
    acceptance_criteria_patterns: string[]  // "Strong AC uses Given/When/Then format..."
  }

  // Generated from rejected patterns
  anti_patterns: {
    common_issues: string[]            // "Avoid vague terms like 'improve performance'..."
    rejection_reasons: string[]        // "Items often rejected for missing edge cases..."
  }

  // Workspace-specific vocabulary
  terminology: {
    approved_terms: string[]           // Terms that correlate with acceptance
    flagged_terms: string[]            // Terms that correlate with rejection
  }

  // INVEST compliance stats
  invest_compliance: {
    independent: number                // % of items that are independent
    negotiable: number
    valuable: number
    estimable: number
    small: number
    testable: number
  }

  generated_at: Date
  data_points_analyzed: number
}
```

### 4.4 Real-Time Quality Coaching

During review, show contextual guidance:

```
┌─────────────────────────────────────────────────────────────┐
│  Title: "Improve system performance"                        │
├─────────────────────────────────────────────────────────────┤
│  ⚠️ Quality Hint                                            │
│                                                             │
│  This title matches patterns that were rejected 73% of      │
│  the time in your workspace:                                │
│                                                             │
│  • "Improve" is vague - consider specific metrics           │
│  • "performance" needs quantification                       │
│                                                             │
│  Similar approved titles:                                   │
│  ✓ "Reduce API response time from 2s to 500ms"             │
│  ✓ "Optimize database queries for user search"             │
│                                                             │
│  [Learn More] [Dismiss]                                     │
└─────────────────────────────────────────────────────────────┘
```

### 4.5 Feedback-Driven Improvement Tracking

Track whether feedback leads to actual improvement:

```typescript
interface ImprovementTracking {
  original_candidate_id: string
  field_type: FieldType
  original_vote: 'NO'
  suggestion_provided: boolean
  suggestion_score: number

  // Track what happened after rejection
  outcome: {
    ado_item_updated: boolean          // Did the ADO item change?
    time_to_update: Duration | null    // How long until it was updated?
    new_content: string | null         // What did it change to?
    re_reviewed: boolean               // Was it reviewed again?
    re_review_result: 'YES' | 'NO' | null
  }

  // Learning signal
  improvement_confirmed: boolean       // Did the change align with suggestion?
}
```

---

## Part 5: Dashboard Design

### 5.1 Dashboard Hierarchy

```
/analytics
├── /overview          # Executive summary for workspace owners
├── /velocity          # Review speed and throughput
├── /quality           # Acceptance rates or quality trends
├── /engagement        # Reviewer participation
├── /insights          # AI-generated patterns and guidance
└── /reviewer/[id]     # Individual reviewer profile
```

### 5.2 Overview Dashboard (Default)

For workspace owners/admins - high-level health at a glance.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Analytics Overview                                      [Week ▼] [...] │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐   │
│  │   234       │  │   78%       │  │   12        │  │   3.2h      │   │
│  │ Reviews     │  │ Acceptance  │  │ Active      │  │ Avg Time to │   │
│  │ This Week   │  │ Rate        │  │ Reviewers   │  │ Resolution  │   │
│  │ ↑12% vs LW  │  │ ↑5% vs LW   │  │ ↓2 vs LW    │  │ ↓0.5h vs LW │   │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘   │
│                                                                         │
│  ┌────────────────────────────────────┐  ┌────────────────────────────┐│
│  │  Review Activity                   │  │  Quality by Field Type     ││
│  │  ▁▃▅▇▆▄▃▅▇█▆▄▃▅                    │  │                            ││
│  │  M T W T F S S M T W T F S S      │  │  Title        ████████ 92% ││
│  │                                    │  │  Description  ██████░░ 71% ││
│  │                        [View All]  │  │  Accept. Crit ████░░░░ 58% ││
│  └────────────────────────────────────┘  └────────────────────────────┘│
│                                                                         │
│  ┌────────────────────────────────────┐  ┌────────────────────────────┐│
│  │  Backlog Burndown                  │  │  Top Patterns This Week    ││
│  │                                    │  │                            ││
│  │  ╲                                 │  │  ⚠ "Missing edge cases"    ││
│  │   ╲    ╱╲                          │  │     23 rejections          ││
│  │    ╲  ╱  ╲                         │  │                            ││
│  │     ╲╱    ╲___                     │  │  ⚠ "Vague acceptance..."   ││
│  │                                    │  │     18 rejections          ││
│  │  Forecast: Complete by Dec 15     │  │                            ││
│  └────────────────────────────────────┘  └────────────────────────────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.3 Insights Dashboard (Quality Intelligence)

The "memory" and "guidance" system in action.

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Quality Insights                                    [This Month ▼]     │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  📊 Your Workspace Quality Profile                                      │
│  ─────────────────────────────────────────────────────────────────────  │
│                                                                         │
│  Based on 1,247 reviews, here's what we've learned:                     │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │  INVEST Compliance Score: 72%                                    │   │
│  │                                                                  │   │
│  │  Independent  ████████████░░░░ 78%                              │   │
│  │  Negotiable   ████████████████ 95%                              │   │
│  │  Valuable     ██████████████░░ 88%                              │   │
│  │  Estimable    ██████████░░░░░░ 65%                              │   │
│  │  Small        ████████░░░░░░░░ 52%  ← Focus Area                │   │
│  │  Testable     ██████████████░░ 85%                              │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  🎯 Top Quality Issues                        📈 Improvement Trends     │
│  ─────────────────────────────                ──────────────────────    │
│                                                                         │
│  1. Missing Edge Cases (23%)                  Vague Language  ↓ 15%    │
│     "AC often lacks error handling"           Missing AC      ↓ 8%     │
│     [View Examples] [Generate Guidance]       Too Broad       ↑ 3%     │
│                                                                         │
│  2. Vague Language (18%)                      📅 Last 30 Days:          │
│     "Terms like 'fast', 'improve'..."         +12% quality improvement │
│     [View Examples] [Generate Guidance]                                 │
│                                                                         │
│  3. Scope Too Broad (15%)                                               │
│     "Stories that span multiple features"                               │
│     [View Examples] [Generate Guidance]                                 │
│                                                                         │
│  ─────────────────────────────────────────────────────────────────────  │
│                                                                         │
│  📖 Auto-Generated Style Guide               [Export PDF] [Share]       │
│  ─────────────────────────────────────────────────────────────────────  │
│                                                                         │
│  ✅ What Works in Your Workspace:                                       │
│                                                                         │
│  • Titles: Start with action verbs (Create, Update, Delete, Display)   │
│  • Descriptions: Include "Context", "Problem", "Expected Outcome"       │
│  • Acceptance Criteria: Use Given/When/Then format with ≥3 scenarios   │
│                                                                         │
│  ❌ Common Anti-Patterns:                                               │
│                                                                         │
│  • Avoid: "Improve performance" → Use: "Reduce load time from X to Y"  │
│  • Avoid: "Handle errors" → Use: "Display error toast when API fails"  │
│  • Avoid: "Make it better" → Use specific, measurable outcomes         │
│                                                                         │
│  [View Full Style Guide →]                                              │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 5.4 Reviewer Profile Dashboard

Individual performance with growth focus (not punishment).

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Reviewer Profile: Jane Smith                                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌───────┐  ┌─────────────────────────────────────────────────────┐    │
│  │ 🥈    │  │  Reviews: 156    Points: 1,420    Rank: #2          │    │
│  │ #2    │  │  Joined: Oct 2024                                   │    │
│  └───────┘  └─────────────────────────────────────────────────────┘    │
│                                                                         │
│  📊 Performance Metrics                                                 │
│  ───────────────────────                                                │
│                                                                         │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐        │
│  │  12.3           │  │  82%            │  │  94%            │        │
│  │  Reviews/Week   │  │  Acceptance     │  │  Agreement      │        │
│  │  ↑ 2.1 vs avg   │  │  Rate           │  │  Rate           │        │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘        │
│                                                                         │
│  📈 Activity Trend                        🎯 Specialization             │
│  ──────────────────                       ─────────────────             │
│                                                                         │
│  ▁▃▅▇▆▄▃▅▇█▆▄▃▅                          Title:       ████░░ 34%      │
│  4 weeks ago → now                        Description: ██████ 48%      │
│                                           Accept Crit: ███░░░ 18%      │
│                                                                         │
│  💡 Insights                                                            │
│  ───────────                                                            │
│                                                                         │
│  • You review 2.1 more items per week than workspace average           │
│  • Your acceptance rate is 4% higher than workspace average            │
│  • You tend to focus on Description fields - consider diversifying     │
│  • Your feedback comments have helped improve 23 work items            │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Part 6: Hybrid Architecture (Tinybird + Supabase)

### 6.1 Architecture Decision

We use a **hybrid architecture** that plays to each platform's strengths:

| Platform | Use Case | Why |
|----------|----------|-----|
| **Tinybird** | Analytics queries, dashboards, leaderboards | Sub-100ms aggregations, time-series optimized |
| **Supabase** | Streaks, achievements, settings, state | ACID transactions, RLS, relational integrity |

```
User Actions (votes, reviews)
         ↓
    ┌────┴────┐
    ↓         ↓
Supabase    Tinybird Events API
(state)     (analytics)
    ↓         ↓
Streaks     Data Sources
Achievements   ↓
Settings    Materialized Views
               ↓
            Pipes (SQL)
               ↓
            API Endpoints
               ↓
         /api/analytics/[endpoint]
               ↓
            Dashboard UI
```

**Implementation Guide:** See [TINYBIRD.md](./TINYBIRD.md) for detailed integration patterns.

### 6.2 Why Tinybird for Analytics?

Based on research, Tinybird is ideal for adno because:

1. **Real-time analytics** - Sub-second queries on millions of events
2. **Multi-tenant by design** - Row-level security with workspace_id filtering
3. **Next.js integration** - Official package with JWT support
4. **Managed infrastructure** - No ClickHouse operations overhead
5. **Cost-effective** - Free tier handles early growth, predictable paid pricing

### 6.3 Why Supabase for Gamification?

Streaks and achievements stay in Supabase because:

1. **Transactional integrity** - Streak updates need atomic operations
2. **Constraints** - Unique indexes, foreign keys for achievement types
3. **Existing RLS** - Already secured by workspace policies
4. **Simplicity** - No need for eventual consistency on state data

### 6.4 Event Schema

```typescript
// Core analytics event schema
interface AnalyticsEvent {
  // Identity
  event_id: string              // UUID
  workspace_id: string          // Multi-tenant isolation
  user_id: string               // Reviewer
  session_id: string            // Group related events

  // Event classification
  event_type: 'review_started' | 'review_completed' | 'suggestion_shown' |
              'suggestion_accepted' | 'comment_added' | 'page_view'

  // Timing
  timestamp: DateTime64(3)      // Millisecond precision

  // Context
  candidate_id: string | null
  field_type: 'TITLE' | 'DESCRIPTION' | 'ACCEPTANCE_CRITERIA' | null

  // Event-specific data
  properties: {
    resolution?: 'YES' | 'NO'
    suggestion_score?: number
    time_spent_ms?: number
    page?: string
    [key: string]: any
  }

  // Device context
  user_agent: string
  device_type: 'desktop' | 'mobile' | 'tablet'
}
```

### 6.3 Data Flow Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Next.js App    │     │   Tinybird      │     │  Analytics UI   │
│                 │     │                 │     │                 │
│  ┌───────────┐  │     │  ┌───────────┐  │     │  ┌───────────┐  │
│  │ Review    │──┼────▶│  │ Events    │  │     │  │ Dashboard │  │
│  │ Actions   │  │     │  │ API       │  │     │  │ Components│  │
│  └───────────┘  │     │  └─────┬─────┘  │     │  └─────┬─────┘  │
│                 │     │        │        │     │        │        │
│  ┌───────────┐  │     │  ┌─────▼─────┐  │     │        │        │
│  │ Tinybird  │  │     │  │ Data      │  │     │        │        │
│  │ Client    │──┼────▶│  │ Source    │  │     │        │        │
│  └───────────┘  │     │  └─────┬─────┘  │     │        │        │
│                 │     │        │        │     │        │        │
│                 │     │  ┌─────▼─────┐  │     │        │        │
│                 │     │  │ Pipes     │  │◀────┼────────┘        │
│                 │     │  │ (SQL)     │  │     │                 │
│                 │     │  └─────┬─────┘  │     │                 │
│                 │     │        │        │     │                 │
│                 │     │  ┌─────▼─────┐  │     │                 │
│                 │◀────┼──│ API       │  │     │                 │
│                 │     │  │ Endpoints │  │     │                 │
│                 │     │  └───────────┘  │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

### 6.4 Key Tinybird Pipes

```sql
-- 1. Review velocity by day
SELECT
  toDate(timestamp) as date,
  workspace_id,
  count(*) as reviews,
  countIf(properties.resolution = 'YES') as yes_votes,
  countIf(properties.resolution = 'NO') as no_votes
FROM analytics_events
WHERE event_type = 'review_completed'
  AND workspace_id = {{String(workspace_id, required=true)}}
  AND timestamp >= {{DateTime(start_date, '2024-01-01')}}
GROUP BY date, workspace_id
ORDER BY date DESC

-- 2. Acceptance rate by field type
SELECT
  properties.field_type as field_type,
  count(*) as total_reviews,
  countIf(properties.resolution = 'YES') as accepted,
  round(accepted / total_reviews * 100, 2) as acceptance_rate
FROM analytics_events
WHERE event_type = 'review_completed'
  AND workspace_id = {{String(workspace_id, required=true)}}
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY field_type

-- 3. Daily active reviewers
SELECT
  toDate(timestamp) as date,
  uniq(user_id) as daily_active_reviewers
FROM analytics_events
WHERE event_type = 'review_completed'
  AND workspace_id = {{String(workspace_id, required=true)}}
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY date
ORDER BY date DESC

-- 4. Reviewer performance
SELECT
  user_id,
  count(*) as total_reviews,
  countIf(properties.resolution = 'YES') as yes_votes,
  round(yes_votes / total_reviews * 100, 2) as acceptance_rate,
  avg(properties.time_spent_ms) as avg_review_time_ms
FROM analytics_events
WHERE event_type = 'review_completed'
  AND workspace_id = {{String(workspace_id, required=true)}}
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY user_id
ORDER BY total_reviews DESC

-- 5. Suggestion effectiveness
SELECT
  toDate(timestamp) as date,
  countIf(event_type = 'suggestion_shown') as suggestions_shown,
  countIf(event_type = 'suggestion_accepted') as suggestions_accepted,
  round(suggestions_accepted / suggestions_shown * 100, 2) as acceptance_rate
FROM analytics_events
WHERE event_type IN ('suggestion_shown', 'suggestion_accepted')
  AND workspace_id = {{String(workspace_id, required=true)}}
  AND timestamp >= now() - INTERVAL 30 DAY
GROUP BY date
ORDER BY date DESC
```

### 6.5 Next.js Integration

```typescript
// lib/analytics/tinybird-client.ts
import { Tinybird } from '@tinybirdco/next-tinybird'

export const tinybird = new Tinybird({
  token: process.env.TINYBIRD_TOKEN!,
  baseUrl: process.env.TINYBIRD_BASE_URL,
})

// Track an event
export async function trackEvent(event: AnalyticsEvent) {
  return tinybird.events.send('analytics_events', event)
}

// Query analytics
export async function getReviewVelocity(workspaceId: string, days: number = 30) {
  return tinybird.query('review_velocity', {
    workspace_id: workspaceId,
    start_date: new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
  })
}
```

```typescript
// In review action (src/app/(app)/(main)/review/actions.ts)
import { trackEvent } from '@/lib/analytics/tinybird-client'

export const voteYes = authAction
  .schema(VoteYesSchema)
  .action(async ({ parsedInput: payload, ctx }) => {
    // ... existing vote logic ...

    // Track analytics event
    await trackEvent({
      event_id: crypto.randomUUID(),
      workspace_id: ctx.workspaceId,
      user_id: ctx.userId,
      session_id: payload.sessionId,
      event_type: 'review_completed',
      timestamp: new Date(),
      candidate_id: payload.candidateId,
      field_type: candidate.field,
      properties: {
        resolution: 'YES',
        suggestion_score: candidate.suggestion_score,
        time_spent_ms: payload.timeSpentMs,
      },
      user_agent: payload.userAgent,
      device_type: detectDeviceType(payload.userAgent),
    })
  })
```

---

## Part 7: Implementation Roadmap

### Phase 1: Foundation (Weeks 1-4)

**Goal:** Core velocity and quality metrics with basic dashboard.

| Task | Priority | Effort |
|------|----------|--------|
| Set up Tinybird workspace and data source | High | 2 days |
| Create analytics event schema and ingestion | High | 3 days |
| Instrument vote actions with event tracking | High | 2 days |
| Build review velocity pipe and endpoint | High | 1 day |
| Build acceptance rate pipe and endpoint | High | 1 day |
| Create `/analytics` route with overview dashboard | High | 3 days |
| Add basic charts (velocity, acceptance rate) | High | 2 days |
| Add period selector (week/month/all-time) | Medium | 1 day |

**Deliverables:**
- Tinybird integration working
- Events flowing from vote actions
- Basic analytics dashboard with 4 key metrics
- Time period filtering

### Phase 2: Engagement & Health (Weeks 5-8)

**Goal:** Reviewer engagement metrics and pipeline health visibility.

| Task | Priority | Effort |
|------|----------|--------|
| Add daily active reviewers tracking | High | 1 day |
| Build reviewer performance pipe | High | 2 days |
| Create backlog burndown visualization | High | 3 days |
| Add cumulative flow diagram | Medium | 2 days |
| Build sync health indicators | Medium | 2 days |
| Create reviewer profile pages | Medium | 3 days |
| Enhance leaderboard with performance metrics | Medium | 2 days |

**Deliverables:**
- DAR and engagement metrics
- Burndown and CFD charts
- Reviewer profiles with individual stats
- Enhanced leaderboard

### Phase 3: Quality Intelligence (Weeks 9-14)

**Goal:** Pattern recognition and organizational learning system.

| Task | Priority | Effort |
|------|----------|--------|
| Design rejection pattern data model | High | 2 days |
| Build pattern detection service | High | 5 days |
| Implement NLP-based quality analysis | High | 5 days |
| Create pattern clustering algorithm | High | 3 days |
| Build style guide generation | Medium | 4 days |
| Create insights dashboard | High | 3 days |
| Add real-time quality hints during review | Medium | 3 days |
| Build improvement tracking | Medium | 3 days |

**Deliverables:**
- Automatic rejection pattern detection
- Auto-generated workspace style guide
- Insights dashboard with quality issues
- Real-time hints during review
- INVEST compliance scoring

### Phase 4: Advanced Features (Weeks 15-20)

**Goal:** Predictive analytics and cross-workspace intelligence.

| Task | Priority | Effort |
|------|----------|--------|
| Build quality prediction model | Medium | 5 days |
| Create completion forecasting | Medium | 3 days |
| Add anomaly detection (velocity drops) | Medium | 3 days |
| Build A/B testing framework for hints | Low | 4 days |
| Create export/reporting features | Medium | 3 days |
| Add custom chart builder | Low | 5 days |
| Implement cross-workspace benchmarking | Low | 4 days |

**Deliverables:**
- Quality prediction before review
- Completion date forecasting
- Anomaly alerts
- Export to PDF/CSV
- Optional: Cross-workspace benchmarks

---

## Part 8: Data Model Changes

### New Tables

```sql
-- Daily aggregated metrics for efficient historical queries
CREATE TABLE daily_workspace_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id),
  metric_date DATE NOT NULL,

  -- Velocity metrics
  total_reviews INT DEFAULT 0,
  yes_votes INT DEFAULT 0,
  no_votes INT DEFAULT 0,
  unique_reviewers INT DEFAULT 0,

  -- Quality metrics
  acceptance_rate DECIMAL(5,2),
  avg_suggestion_score DECIMAL(5,2),

  -- Timing metrics
  avg_time_to_first_review_ms BIGINT,
  avg_time_to_resolution_ms BIGINT,

  -- Backlog metrics
  pending_count INT DEFAULT 0,
  accepted_count INT DEFAULT 0,
  needs_revision_count INT DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(workspace_id, metric_date)
);

-- Detected quality patterns
CREATE TABLE quality_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id),

  pattern_type TEXT NOT NULL, -- 'VAGUE_LANGUAGE', 'MISSING_AC', etc.
  pattern_name TEXT NOT NULL,
  description TEXT,

  -- Statistics
  occurrence_count INT DEFAULT 0,
  last_occurrence_at TIMESTAMPTZ,

  -- Examples
  example_candidate_ids UUID[],

  -- Generated guidance
  guidance_text TEXT,

  -- Field distribution
  field_distribution JSONB, -- {"TITLE": 5, "DESCRIPTION": 12, ...}

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workspace style guide (auto-generated)
CREATE TABLE workspace_style_guides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID UNIQUE REFERENCES workspaces(id),

  -- Best practices
  title_patterns JSONB,
  description_patterns JSONB,
  acceptance_criteria_patterns JSONB,

  -- Anti-patterns
  anti_patterns JSONB,

  -- Terminology
  approved_terms TEXT[],
  flagged_terms TEXT[],

  -- INVEST scores
  invest_scores JSONB,

  -- Meta
  data_points_analyzed INT,
  generated_at TIMESTAMPTZ DEFAULT NOW(),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Track improvement after feedback
CREATE TABLE improvement_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id),
  original_candidate_id UUID REFERENCES candidates(id),

  -- Original state
  original_vote_resolution TEXT, -- 'NO'
  original_content TEXT,
  suggestion_provided BOOLEAN,
  suggestion_score DECIMAL,

  -- Outcome tracking
  ado_updated BOOLEAN DEFAULT FALSE,
  ado_updated_at TIMESTAMPTZ,
  new_content TEXT,

  -- Re-review
  re_reviewed BOOLEAN DEFAULT FALSE,
  re_review_candidate_id UUID REFERENCES candidates(id),
  re_review_result TEXT, -- 'YES' or 'NO'

  -- Learning signal
  improvement_confirmed BOOLEAN,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Candidate Table Updates

```sql
-- Add timing fields to candidates
ALTER TABLE candidates
ADD COLUMN first_reviewed_at TIMESTAMPTZ,
ADD COLUMN resolved_at TIMESTAMPTZ;

-- Trigger to set first_reviewed_at
CREATE OR REPLACE FUNCTION set_first_reviewed_at()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE candidates
  SET first_reviewed_at = NEW.created_at
  WHERE id = NEW.candidate_id
    AND first_reviewed_at IS NULL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_first_reviewed_at
AFTER INSERT ON votes
FOR EACH ROW
EXECUTE FUNCTION set_first_reviewed_at();
```

---

## Part 9: Success Metrics

### Key Performance Indicators

| Metric | Baseline | Target (6 months) | Why It Matters |
|--------|----------|-------------------|----------------|
| **Workspace Acceptance Rate** | Measure current | +15% improvement | Core quality metric |
| **Time to First Review** | Measure current | -30% reduction | Responsiveness |
| **Daily Active Reviewers** | Measure current | +25% increase | Engagement |
| **Pattern Detection Accuracy** | N/A | 80%+ precision | Learning system quality |
| **Suggestion Adoption Rate** | Measure current | +20% improvement | AI effectiveness |
| **Style Guide Utility** | N/A | 70%+ "helpful" rating | Educational value |

### User Feedback Loops

- Post-review quick survey (optional): "Was this item easy to review?"
- Style guide feedback: "Was this guidance helpful?"
- Pattern accuracy: "Is this pattern correctly identified?"

---

## Part 10: Conclusion

This analytics design transforms adno from a simple review tool into a **quality intelligence platform**. By learning from crowdsourced feedback patterns, generating organizational style guides, and providing real-time quality coaching, adno can actively improve work item quality across the ADO backlog.

The key innovations are:

1. **Double-loop learning** - Not just tracking metrics, but building organizational capability
2. **Crowdsourced intelligence** - Aggregating reviewer judgment into actionable guidance
3. **Predictive quality** - Flagging issues before review, not just after
4. **Educational integration** - Teaching better requirements writing through feedback

With Tinybird as the analytics infrastructure, adno can deliver real-time insights at scale while maintaining multi-tenant isolation and developer-friendly integration patterns.

---

## Appendix: Research Sources

### Platform Analysis
- Linear: Insights, Dashboards, Cycle Analytics, AI Similar Issues
- Jira: Velocity Charts, Burndown, CFD, Control Charts, Atlassian Intelligence
- GitHub: Repository Insights, PR Analytics, Copilot Metrics, DORA/SPACE Frameworks

### Requirements Quality
- INVEST Criteria (Bill Wake, Agile Alliance)
- ISO/IEC/IEEE 29148:2018 Requirements Engineering Standard
- NLP4RE: Natural Language Processing for Requirements Engineering
- QuARS, ARM, QVscribe (NLP Tools)
- Flesch-Kincaid Readability Metrics

### Analytics Infrastructure
- Tinybird: Managed ClickHouse, Events API, Multi-tenant Patterns, Next.js Integration

### Organizational Learning
- Single-loop vs. Double-loop Learning (Argyris & Schön)
- Learning from Failure Research
- Gamification in Requirements Engineering

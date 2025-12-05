import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { PatternList } from '@/app/(app)/(main)/analytics/insights/_components/pattern-list'
import type { QualityPattern } from '@/lib/db/queries/analytics'

// Mock pattern data based on the actual pattern types
const mockPatterns: QualityPattern[] = [
  {
    id: '1',
    workspace_id: 'ws-1',
    pattern_type: 'VAGUE_LANGUAGE',
    pattern_name: 'Vague Language',
    description: 'Content uses imprecise terms that lack measurable criteria',
    occurrence_count: 23,
    guidance_text: 'Replace vague terms like "improve", "fast", "better" with specific, measurable criteria. For example, instead of "fast response time", say "response time under 200ms".',
    field_distribution: { TITLE: 5, DESCRIPTION: 12, ACCEPTANCE_CRITERIA: 6 },
    example_candidate_ids: ['c1', 'c2', 'c3'],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '2',
    workspace_id: 'ws-1',
    pattern_type: 'MISSING_CONTEXT',
    pattern_name: 'Missing Context',
    description: 'Content is too brief to understand the requirement',
    occurrence_count: 18,
    guidance_text: 'Provide more context about the problem being solved, who it affects, and why it matters. Include background information and expected outcomes.',
    field_distribution: { TITLE: 3, DESCRIPTION: 10, ACCEPTANCE_CRITERIA: 5 },
    example_candidate_ids: ['c4', 'c5'],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '3',
    workspace_id: 'ws-1',
    pattern_type: 'TOO_BROAD',
    pattern_name: 'Scope Too Broad',
    description: 'Content describes multiple features or an unclear scope',
    occurrence_count: 12,
    guidance_text: 'Break down large requirements into smaller, focused user stories. Each story should deliver a single piece of value that can be completed in one sprint.',
    field_distribution: { TITLE: 2, DESCRIPTION: 8, ACCEPTANCE_CRITERIA: 2 },
    example_candidate_ids: ['c6'],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '4',
    workspace_id: 'ws-1',
    pattern_type: 'UNTESTABLE',
    pattern_name: 'Untestable Criteria',
    description: 'Acceptance criteria cannot be objectively verified',
    occurrence_count: 9,
    guidance_text: 'Use the Given/When/Then format or include specific conditions that can be checked. Include edge cases and specify what "done" looks like.',
    field_distribution: { ACCEPTANCE_CRITERIA: 9 },
    example_candidate_ids: ['c7', 'c8'],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '5',
    workspace_id: 'ws-1',
    pattern_type: 'IMPLEMENTATION_DETAIL',
    pattern_name: 'Implementation Detail',
    description: 'Content specifies technical implementation rather than business need',
    occurrence_count: 7,
    guidance_text: 'Focus on the "what" and "why", not the "how". Requirements should describe business value, not technical solutions. Let the development team decide implementation.',
    field_distribution: { DESCRIPTION: 5, ACCEPTANCE_CRITERIA: 2 },
    example_candidate_ids: ['c9'],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '6',
    workspace_id: 'ws-1',
    pattern_type: 'MISSING_ACCEPTANCE_CRITERIA',
    pattern_name: 'Missing Acceptance Criteria',
    description: 'No clear acceptance criteria defined',
    occurrence_count: 5,
    guidance_text: 'Add specific, testable acceptance criteria. Each criterion should be independently verifiable and cover both happy path and edge cases.',
    field_distribution: { ACCEPTANCE_CRITERIA: 5 },
    example_candidate_ids: ['c10'],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '7',
    workspace_id: 'ws-1',
    pattern_type: 'LOW_READABILITY',
    pattern_name: 'Low Readability',
    description: 'Content is difficult to understand due to complex language',
    occurrence_count: 3,
    guidance_text: 'Use shorter sentences and simpler words. Aim for a reading level that all stakeholders can understand. Avoid jargon unless necessary.',
    field_distribution: { DESCRIPTION: 2, ACCEPTANCE_CRITERIA: 1 },
    example_candidate_ids: [],
    last_seen_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

const meta = {
  title: 'Analytics/PatternList',
  component: PatternList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Displays a list of detected quality patterns from rejected work items. Patterns are automatically detected during the review process and help teams identify common issues.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-2xl bg-peachy-cream p-6 rounded-lg">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PatternList>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Empty state shown when no patterns have been detected yet.
 * Uses the EmptyState component with messaging about automatic detection.
 */
export const Empty: Story = {
  args: {
    patterns: [],
  },
}

/**
 * Shows all pattern types with realistic occurrence counts.
 * Patterns are sorted by occurrence count (highest first).
 */
export const WithPatterns: Story = {
  args: {
    patterns: mockPatterns,
  },
}

/**
 * A minimal example with just one pattern detected.
 */
export const SinglePattern: Story = {
  args: {
    patterns: [mockPatterns[0]],
  },
}

/**
 * Shows a pattern without guidance text.
 */
export const PatternWithoutGuidance: Story = {
  args: {
    patterns: [
      {
        ...mockPatterns[0],
        guidance_text: null,
      },
    ],
  },
}

/**
 * High frequency patterns indicating significant quality issues.
 */
export const HighFrequencyPatterns: Story = {
  args: {
    patterns: mockPatterns.slice(0, 3).map((p, i) => ({
      ...p,
      occurrence_count: 50 - i * 10,
    })),
  },
}

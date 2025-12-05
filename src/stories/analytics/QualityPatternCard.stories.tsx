import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { QualityPatternCard } from '@/app/(app)/(main)/analytics/insights/_components/quality-pattern-card'
import type { QualityPattern } from '@/lib/db/queries/analytics'
import { Stack } from '@/components/layout'

// Base pattern factory
const createPattern = (
  overrides: Partial<QualityPattern>
): QualityPattern => ({
  id: '1',
  workspace_id: 'ws-1',
  pattern_type: 'VAGUE_LANGUAGE',
  pattern_name: 'Vague Language',
  description: 'Content uses imprecise terms that lack measurable criteria',
  occurrence_count: 15,
  guidance_text: 'Replace vague terms like "improve", "fast", "better" with specific, measurable criteria.',
  field_distribution: { TITLE: 5, DESCRIPTION: 8, ACCEPTANCE_CRITERIA: 2 },
  example_candidate_ids: [],
  last_seen_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
})

const meta = {
  title: 'Analytics/QualityPatternCard',
  component: QualityPatternCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Individual quality pattern card showing pattern name, occurrence count, description, and optional guidance. Each pattern type has a unique color-coded left border.',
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
} satisfies Meta<typeof QualityPatternCard>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Vague Language pattern - amber/warning border
 */
export const VagueLanguage: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'VAGUE_LANGUAGE',
      pattern_name: 'Vague Language',
      description: 'Content uses imprecise terms that lack measurable criteria',
      occurrence_count: 23,
      guidance_text: 'Replace vague terms like "improve", "fast", "better" with specific, measurable criteria. For example, instead of "fast response time", say "response time under 200ms".',
    }),
  },
}

/**
 * Missing Context pattern - amber/warning border
 */
export const MissingContext: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'MISSING_CONTEXT',
      pattern_name: 'Missing Context',
      description: 'Content is too brief to understand the requirement',
      occurrence_count: 18,
      guidance_text: 'Provide more context about the problem being solved, who it affects, and why it matters. Include background information and expected outcomes.',
    }),
  },
}

/**
 * Too Broad pattern - red/error border
 */
export const TooBroad: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'TOO_BROAD',
      pattern_name: 'Scope Too Broad',
      description: 'Content describes multiple features or an unclear scope',
      occurrence_count: 12,
      guidance_text: 'Break down large requirements into smaller, focused user stories. Each story should deliver a single piece of value that can be completed in one sprint.',
    }),
  },
}

/**
 * Untestable pattern - purple border
 */
export const Untestable: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'UNTESTABLE',
      pattern_name: 'Untestable Criteria',
      description: 'Acceptance criteria cannot be objectively verified',
      occurrence_count: 9,
      guidance_text: 'Use the Given/When/Then format or include specific conditions that can be checked. Include edge cases and specify what "done" looks like.',
    }),
  },
}

/**
 * Implementation Detail pattern - blue border
 */
export const ImplementationDetail: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'IMPLEMENTATION_DETAIL',
      pattern_name: 'Implementation Detail',
      description: 'Content specifies technical implementation rather than business need',
      occurrence_count: 7,
      guidance_text: 'Focus on the "what" and "why", not the "how". Requirements should describe business value, not technical solutions. Let the development team decide implementation.',
    }),
  },
}

/**
 * Missing Acceptance Criteria pattern - pink border
 */
export const MissingAcceptanceCriteria: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'MISSING_ACCEPTANCE_CRITERIA',
      pattern_name: 'Missing Acceptance Criteria',
      description: 'No clear acceptance criteria defined',
      occurrence_count: 5,
      guidance_text: 'Add specific, testable acceptance criteria. Each criterion should be independently verifiable and cover both happy path and edge cases.',
    }),
  },
}

/**
 * Low Readability pattern - cyan border
 */
export const LowReadability: Story = {
  args: {
    pattern: createPattern({
      pattern_type: 'LOW_READABILITY',
      pattern_name: 'Low Readability',
      description: 'Content is difficult to understand due to complex language',
      occurrence_count: 3,
      guidance_text: 'Use shorter sentences and simpler words. Aim for a reading level that all stakeholders can understand. Avoid jargon unless necessary.',
    }),
  },
}

/**
 * Pattern without guidance text
 */
export const WithoutGuidance: Story = {
  args: {
    pattern: createPattern({
      guidance_text: null,
    }),
  },
}

/**
 * High occurrence count
 */
export const HighOccurrenceCount: Story = {
  args: {
    pattern: createPattern({
      occurrence_count: 156,
    }),
  },
}

/**
 * Low occurrence count
 */
export const LowOccurrenceCount: Story = {
  args: {
    pattern: createPattern({
      occurrence_count: 1,
    }),
  },
}

/**
 * All pattern types displayed together to compare colors
 */
export const AllPatternTypes: Story = {
  render: () => (
    <Stack gap={0}>
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'VAGUE_LANGUAGE',
          pattern_name: 'Vague Language',
          description: 'Content uses imprecise terms that lack measurable criteria',
          occurrence_count: 23,
        })}
      />
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'MISSING_CONTEXT',
          pattern_name: 'Missing Context',
          description: 'Content is too brief to understand the requirement',
          occurrence_count: 18,
        })}
      />
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'TOO_BROAD',
          pattern_name: 'Scope Too Broad',
          description: 'Content describes multiple features or an unclear scope',
          occurrence_count: 12,
        })}
      />
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'UNTESTABLE',
          pattern_name: 'Untestable Criteria',
          description: 'Acceptance criteria cannot be objectively verified',
          occurrence_count: 9,
        })}
      />
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'IMPLEMENTATION_DETAIL',
          pattern_name: 'Implementation Detail',
          description: 'Content specifies technical implementation rather than business need',
          occurrence_count: 7,
        })}
      />
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'MISSING_ACCEPTANCE_CRITERIA',
          pattern_name: 'Missing Acceptance Criteria',
          description: 'No clear acceptance criteria defined',
          occurrence_count: 5,
        })}
      />
      <QualityPatternCard
        pattern={createPattern({
          pattern_type: 'LOW_READABILITY',
          pattern_name: 'Low Readability',
          description: 'Content is difficult to understand due to complex language',
          occurrence_count: 3,
        })}
      />
    </Stack>
  ),
}

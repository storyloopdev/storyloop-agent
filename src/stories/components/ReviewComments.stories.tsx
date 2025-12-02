import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { CommentItem } from '@/app/(app)/(main)/review/_components/comment-item'
import { CommentList, type CommentData } from '@/app/(app)/(main)/review/_components/comment-list'
import { Stack } from '@/components/layout'

// ============================================================================
// CommentItem Stories
// ============================================================================

const meta = {
  title: 'Components/ReviewComments/CommentItem',
  component: CommentItem,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A single comment displayed in the review interface. Features a mini field pill (Linear-inspired), comment content, author name, and relative timestamp. Uses subtle typography hierarchy with generous whitespace.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof CommentItem>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    content: 'The acceptance criteria could be more specific about the expected behavior.',
    fieldLabel: 'Acceptance Criteria',
    authorName: 'Sarah Chen',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
  },
}

export const TitleField: Story = {
  args: {
    content: 'Consider making the title more action-oriented.',
    fieldLabel: 'Title',
    authorName: 'Alex Kim',
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 mins ago
  },
}

export const DescriptionField: Story = {
  args: {
    content: 'Missing persona and goal. Who is this for?',
    fieldLabel: 'Description',
    authorName: 'Jordan Lee',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
  },
}

export const NoFieldLabel: Story = {
  args: {
    content: 'General feedback about the work item quality.',
    fieldLabel: null,
    authorName: 'Chris Taylor',
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 mins ago
  },
}

export const LongComment: Story = {
  args: {
    content:
      'This acceptance criteria is too vague. Please specify the exact expected behavior, including edge cases and error handling. Consider using Given/When/Then format for clarity.',
    fieldLabel: 'Acceptance Criteria',
    authorName: 'Morgan Smith',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
  },
}

// ============================================================================
// CommentList Stories (using render function for composition demos)
// ============================================================================

const sampleComments: CommentData[] = [
  {
    id: '1',
    content: 'The acceptance criteria could be more specific about error handling.',
    dynamicFieldId: 'field_acceptance_criteria',
    fieldLabel: 'Acceptance Criteria',
    authorName: 'Sarah Chen',
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
  {
    id: '2',
    content: 'Consider adding a Given/When/Then format for testability.',
    dynamicFieldId: 'field_acceptance_criteria',
    fieldLabel: 'Acceptance Criteria',
    authorName: 'Alex Kim',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '3',
    content: 'Title is clear and action-oriented. Good job!',
    dynamicFieldId: 'field_title',
    fieldLabel: 'Title',
    authorName: 'Jordan Lee',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
]

// Stories that use render() need explicit args to satisfy TypeScript
export const CommentListExample: Story = {
  args: {
    content: '',
    fieldLabel: null,
    authorName: '',
    createdAt: '',
  },
  render: () => (
    <div className="max-w-md">
      <CommentList comments={sampleComments} />
    </div>
  ),
}

export const EmptyCommentList: Story = {
  args: {
    content: '',
    fieldLabel: null,
    authorName: '',
    createdAt: '',
  },
  render: () => (
    <div className="max-w-md">
      <CommentList comments={[]} />
    </div>
  ),
}

export const SingleComment: Story = {
  args: {
    content: '',
    fieldLabel: null,
    authorName: '',
    createdAt: '',
  },
  render: () => (
    <div className="max-w-md">
      <CommentList comments={[sampleComments[0]]} />
    </div>
  ),
}

// ============================================================================
// Full Comments Section Preview
// ============================================================================

export const FullCommentsPreview: Story = {
  args: {
    content: '',
    fieldLabel: null,
    authorName: '',
    createdAt: '',
  },
  render: () => (
    <div className="max-w-md rounded-lg border border-border/30 bg-card p-6">
      <Stack gap={4}>
        <p className="text-sm text-muted-foreground">
          Comments section as it appears below vote buttons (Linear-inspired)
        </p>
        <div className="space-y-4 pt-2">
          {/* Ghost trigger - matches new comment-input collapsed state */}
          <button
            type="button"
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted-foreground/50 transition-colors hover:bg-muted/30 hover:text-muted-foreground/70"
          >
            Add a comment...
          </button>
          <CommentList comments={sampleComments} />
        </div>
      </Stack>
    </div>
  ),
}

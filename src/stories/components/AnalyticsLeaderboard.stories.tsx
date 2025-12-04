import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LeaderboardContent } from '@/app/(app)/(main)/analytics/_components/leaderboard'
import type { EnrichedUserEngagement } from '@/lib/api/analytics/server'

// Helper to create complete mock user data
function createMockUser(
  id: string,
  name: string,
  reviews: number,
  rate: number
): EnrichedUserEngagement {
  const yesVotes = Math.round(reviews * (rate / 100))
  return {
    user_id: id,
    name,
    email: `${id}@example.com`,
    total_reviews: reviews,
    yes_votes: yesVotes,
    no_votes: reviews - yesVotes,
    acceptance_rate: rate,
    first_review: '2024-01-15',
    last_review: '2024-12-01',
    active_days: Math.floor(reviews / 3),
  }
}

const mockUsers: EnrichedUserEngagement[] = [
  createMockUser('u1', 'Sarah Chen', 89, 94),
  createMockUser('u2', 'Mike Torres', 75, 88),
  createMockUser('u3', 'Jen Kim', 72, 82),
  createMockUser('u4', 'Alex P.', 64, 76),
  createMockUser('u5', 'Jordan L.', 56, 71),
  createMockUser('u6', 'Casey M.', 51, 65),
  createMockUser('u7', 'Taylor R.', 49, 58),
  createMockUser('u8', 'Morgan S.', 45, 52),
]

const mockLowQuality: EnrichedUserEngagement[] = [
  createMockUser('u1', 'New Reviewer', 12, 42),
  createMockUser('u2', 'Learning User', 8, 55),
  createMockUser('u3', 'Getting Better', 15, 67),
]

const meta = {
  title: 'Analytics/Leaderboard',
  component: LeaderboardContent,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Team ranking display for analytics dashboard. Unified list with accent styling for top 3 positions (gold/silver/bronze left borders, trophy/medal icons). Scales gracefully from 1 to 100 users.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-lg">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    users: {
      control: 'object',
      description: 'Array of user engagement data',
    },
    currentUserId: {
      control: 'text',
      description: 'ID of the current user for highlighting',
    },
  },
} satisfies Meta<typeof LeaderboardContent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    users: mockUsers,
    currentUserId: 'other',
  },
}

export const CurrentUserHighlighted: Story = {
  name: 'Current User Highlighted',
  parameters: {
    docs: {
      description: {
        story: 'When current user is in the list, their row shows a blue highlight and "(you)" label.',
      },
    },
  },
  args: {
    users: mockUsers,
    currentUserId: 'u4',
  },
}

export const CurrentUserIsFirst: Story = {
  name: 'Current User is #1',
  parameters: {
    docs: {
      description: {
        story: 'When current user is first, they get gold row accent (left border, trophy icon, amber background) plus blue "(you)" indicator.',
      },
    },
  },
  args: {
    users: mockUsers,
    currentUserId: 'u1',
  },
}

export const TopThreeOnly: Story = {
  name: 'Only Top 3',
  parameters: {
    docs: {
      description: {
        story: 'Shows gold (#1), silver (#2), and bronze (#3) accent treatments with left borders and medal icons.',
      },
    },
  },
  args: {
    users: mockUsers.slice(0, 3),
    currentUserId: 'other',
  },
}

export const SingleUser: Story = {
  name: 'Single User',
  parameters: {
    docs: {
      description: {
        story: 'Single user displays as a clean gold row - no awkward podium or empty space.',
      },
    },
  },
  args: {
    users: mockUsers.slice(0, 1),
    currentUserId: 'other',
  },
}

export const LowQualityScores: Story = {
  name: 'Low Quality Scores',
  parameters: {
    docs: {
      description: {
        story: 'Acceptance rates below 60% show in red, 60-79% in amber, 80%+ in emerald.',
      },
    },
  },
  args: {
    users: mockLowQuality,
    currentUserId: 'other',
  },
}

export const MixedQuality: Story = {
  name: 'Mixed Quality Scores',
  parameters: {
    docs: {
      description: {
        story: 'Shows the full range of quality indicators from red to emerald.',
      },
    },
  },
  args: {
    users: [
      createMockUser('u1', 'Top Performer', 120, 96),
      createMockUser('u2', 'Good Quality', 85, 82),
      createMockUser('u3', 'Needs Improvement', 60, 68),
      createMockUser('u4', 'Below Target', 45, 55),
      createMockUser('u5', 'Critical', 30, 38),
    ],
    currentUserId: 'u3',
  },
}

export const Empty: Story = {
  name: 'Empty State',
  parameters: {
    docs: {
      description: {
        story: 'Shows when no team members have review activity yet.',
      },
    },
  },
  args: {
    users: [],
    currentUserId: 'other',
  },
}

export const LongNames: Story = {
  name: 'Long Names (Truncation)',
  args: {
    users: [
      createMockUser('u1', 'Alexandria Bartholomew-Richardson III', 89, 94),
      createMockUser('u2', 'Christopher Wellington-Smythe', 75, 88),
      createMockUser('u3', "Jennifer O'Connor-MacDonald", 72, 82),
    ],
    currentUserId: 'u2',
  },
}

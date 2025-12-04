import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LeaderboardRow } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-row'
import { LeaderboardCard } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-card'
import type { LeaderboardEntry } from '@/lib/db/queries/point-events'

const mockEntries: Record<string, LeaderboardEntry> = {
  first: { rank: 1, userId: 'u1', username: 'sarahchen', name: 'Sarah Chen', totalPoints: 247, eventCount: 89, percentOfLeader: 100, gapToFirst: 0 },
  second: { rank: 2, userId: 'u2', username: 'miketorres', name: 'Mike Torres', totalPoints: 209, eventCount: 75, percentOfLeader: 85, gapToFirst: 38 },
  third: { rank: 3, userId: 'u3', username: 'jenkim', name: 'Jen Kim', totalPoints: 201, eventCount: 72, percentOfLeader: 81, gapToFirst: 46 },
  fourth: { rank: 4, userId: 'u4', username: 'alexp', name: 'Alex P.', totalPoints: 178, eventCount: 64, percentOfLeader: 72, gapToFirst: 69 },
  outsideTop10: { rank: 15, userId: 'u15', username: 'currentuser', name: 'Current User', totalPoints: 67, eventCount: 24, percentOfLeader: 27, gapToFirst: 180 },
}

const meta = {
  title: 'Leaderboard/LeaderboardRow',
  component: LeaderboardRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Single row in leaderboard displaying rank badge, avatar, name, points, and review count. Supports highlighting for current user and showing gap to leader.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <LeaderboardCard>
          <Story />
        </LeaderboardCard>
      </div>
    ),
  ],
  argTypes: {
    entry: {
      control: 'object',
      description: 'Leaderboard entry data including rank, user info, and stats',
    },
    isCurrentUser: {
      control: 'boolean',
      description: 'Whether this row represents the current logged-in user',
    },
    showGapToFirst: {
      control: 'boolean',
      description: 'Show gap to #1 instead of review count (used in footer)',
    },
  },
} satisfies Meta<typeof LeaderboardRow>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    entry: mockEntries.fourth,
    isCurrentUser: false,
    showGapToFirst: false,
  },
}

export const FirstPlace: Story = {
  parameters: {
    docs: {
      description: {
        story: 'First place gets a gold badge and amber background highlight.',
      },
    },
  },
  args: {
    entry: mockEntries.first,
    isCurrentUser: false,
  },
}

export const SecondPlace: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Second place gets a silver badge.',
      },
    },
  },
  args: {
    entry: mockEntries.second,
    isCurrentUser: false,
  },
}

export const ThirdPlace: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Third place gets a bronze badge.',
      },
    },
  },
  args: {
    entry: mockEntries.third,
    isCurrentUser: false,
  },
}

export const CurrentUser: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Current user gets a blue highlight and "(you)" label.',
      },
    },
  },
  args: {
    entry: mockEntries.fourth,
    isCurrentUser: true,
  },
}

export const CurrentUserIsFirst: Story = {
  name: 'Current User is #1',
  parameters: {
    docs: {
      description: {
        story: 'When current user is #1, they get the gold styling with the "(you)" label.',
      },
    },
  },
  args: {
    entry: mockEntries.first,
    isCurrentUser: true,
  },
}

export const WithGapToFirst: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Shows gap to leader instead of review count. Used in footer for users outside top 10.',
      },
    },
  },
  args: {
    entry: mockEntries.outsideTop10,
    isCurrentUser: true,
    showGapToFirst: true,
  },
}

export const TopThreeBadges: Story = {
  name: 'Top 3 Badges',
  parameters: {
    docs: {
      description: {
        story: 'Comparison of rank badges for positions 1, 2, and 3.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <LeaderboardCard>
          <div className="divide-y divide-neutral-100">
            <LeaderboardRow entry={mockEntries.first} isCurrentUser={false} />
            <LeaderboardRow entry={mockEntries.second} isCurrentUser={false} />
            <LeaderboardRow entry={mockEntries.third} isCurrentUser={false} />
          </div>
        </LeaderboardCard>
      </div>
    ),
  ],
  render: () => null,
}

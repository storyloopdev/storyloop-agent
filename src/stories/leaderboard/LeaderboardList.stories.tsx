import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LeaderboardList } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-list'
import { LeaderboardCard } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-card'
import { LeaderboardFooter } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-footer'
import { LeaderboardEmptyState } from '@/app/(app)/(main)/leaderboard/_components/empty-state'
import type { LeaderboardEntry } from '@/lib/db/queries/point-events'

const mockLeaders: LeaderboardEntry[] = [
  { rank: 1, userId: 'u1', username: 'sarahchen', name: 'Sarah Chen', totalPoints: 247, eventCount: 89, percentOfLeader: 100, gapToFirst: 0 },
  { rank: 2, userId: 'u2', username: 'miketorres', name: 'Mike Torres', totalPoints: 209, eventCount: 75, percentOfLeader: 85, gapToFirst: 38 },
  { rank: 3, userId: 'u3', username: 'jenkim', name: 'Jen Kim', totalPoints: 201, eventCount: 72, percentOfLeader: 81, gapToFirst: 46 },
  { rank: 4, userId: 'u4', username: 'alexp', name: 'Alex P.', totalPoints: 178, eventCount: 64, percentOfLeader: 72, gapToFirst: 69 },
  { rank: 5, userId: 'u5', username: 'jordanl', name: 'Jordan L.', totalPoints: 156, eventCount: 56, percentOfLeader: 63, gapToFirst: 91 },
  { rank: 6, userId: 'u6', username: 'caseym', name: 'Casey M.', totalPoints: 142, eventCount: 51, percentOfLeader: 57, gapToFirst: 105 },
  { rank: 7, userId: 'u7', username: 'taylorr', name: 'Taylor R.', totalPoints: 138, eventCount: 49, percentOfLeader: 56, gapToFirst: 109 },
  { rank: 8, userId: 'u8', username: 'morgans', name: 'Morgan S.', totalPoints: 125, eventCount: 45, percentOfLeader: 51, gapToFirst: 122 },
  { rank: 9, userId: 'u9', username: 'rileyw', name: 'Riley W.', totalPoints: 118, eventCount: 42, percentOfLeader: 48, gapToFirst: 129 },
  { rank: 10, userId: 'u10', username: 'jamied', name: 'Jamie D.', totalPoints: 105, eventCount: 38, percentOfLeader: 43, gapToFirst: 142 },
]

const mockCurrentUserOutside: LeaderboardEntry = {
  rank: 15,
  userId: 'current',
  username: 'currentuser',
  name: 'Current User',
  totalPoints: 67,
  eventCount: 24,
  percentOfLeader: 27,
  gapToFirst: 180,
}

const meta = {
  title: 'Leaderboard/LeaderboardList',
  component: LeaderboardList,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Ranked list of leaderboard entries with automatic highlighting for the current user. Renders LeaderboardRow for each entry.',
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
    entries: {
      control: 'object',
      description: 'Array of leaderboard entries to display',
    },
    currentUserId: {
      control: 'text',
      description: 'ID of the current user for highlighting',
    },
  },
} satisfies Meta<typeof LeaderboardList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    entries: mockLeaders,
    currentUserId: 'other',
  },
}

export const CurrentUserInList: Story = {
  name: 'Current User Highlighted',
  parameters: {
    docs: {
      description: {
        story: 'When current user is in the list, their row is highlighted with a blue background.',
      },
    },
  },
  args: {
    entries: mockLeaders,
    currentUserId: mockLeaders[4].userId,
  },
}

export const CurrentUserIsFirst: Story = {
  name: 'Current User is #1',
  args: {
    entries: mockLeaders,
    currentUserId: mockLeaders[0].userId,
  },
}

export const FewEntries: Story = {
  name: 'Only 3 Contributors',
  parameters: {
    docs: {
      description: {
        story: 'Leaderboard with only a few entries.',
      },
    },
  },
  args: {
    entries: mockLeaders.slice(0, 3),
    currentUserId: 'other',
  },
}

export const WithFooter: Story = {
  name: 'With User Footer',
  parameters: {
    docs: {
      description: {
        story: 'When current user is outside top 10, a footer shows their position with gap to leader.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <LeaderboardCard>
          <Story />
          <LeaderboardFooter currentUser={mockCurrentUserOutside} />
        </LeaderboardCard>
      </div>
    ),
  ],
  args: {
    entries: mockLeaders,
    currentUserId: 'other',
  },
}

export const EmptyState: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Empty state shown when no contributors exist yet.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-xl">
        <LeaderboardCard>
          <LeaderboardEmptyState />
        </LeaderboardCard>
      </div>
    ),
  ],
  render: () => null,
}

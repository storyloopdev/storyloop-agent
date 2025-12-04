import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { LeaderboardHeader } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-header'
import { LeaderboardList } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-list'
import { LeaderboardCard } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-card'
import { LeaderboardFooter } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-footer'
import { LeaderboardEmptyState } from '@/app/(app)/(main)/leaderboard/_components/empty-state'
import { Stack } from '@/components/layout'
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

const meta: Meta = {
  title: 'Leaderboard/Composition',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Complete leaderboard pattern combining header with period selector, ranked list, and optional footer for users outside top 10.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="max-w-xl mx-auto">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof meta>

export const Complete: Story = {
  name: 'Complete Leaderboard',
  parameters: {
    docs: {
      description: {
        story: 'Full leaderboard with header, list, and footer showing user position outside top 10.',
      },
    },
  },
  render: () => (
    <Stack gap={4}>
      <LeaderboardHeader currentPeriod="month" />
      <LeaderboardCard>
        <LeaderboardList entries={mockLeaders} currentUserId="other" />
        <LeaderboardFooter currentUser={mockCurrentUserOutside} />
      </LeaderboardCard>
    </Stack>
  ),
}

export const UserInTop10: Story = {
  name: 'User in Top 10',
  parameters: {
    docs: {
      description: {
        story: 'When user is in top 10, no footer is shown. Their row is highlighted in the list.',
      },
    },
  },
  render: () => (
    <Stack gap={4}>
      <LeaderboardHeader currentPeriod="week" />
      <LeaderboardCard>
        <LeaderboardList entries={mockLeaders} currentUserId={mockLeaders[6].userId} />
      </LeaderboardCard>
    </Stack>
  ),
}

export const UserIsFirst: Story = {
  name: 'User is #1',
  parameters: {
    docs: {
      description: {
        story: 'When user is in first place, they get gold styling with the "(you)" indicator.',
      },
    },
  },
  render: () => (
    <Stack gap={4}>
      <LeaderboardHeader currentPeriod="alltime" />
      <LeaderboardCard>
        <LeaderboardList entries={mockLeaders} currentUserId={mockLeaders[0].userId} />
      </LeaderboardCard>
    </Stack>
  ),
}

export const Empty: Story = {
  name: 'Empty State',
  parameters: {
    docs: {
      description: {
        story: 'Shown when no contributors exist for the selected period.',
      },
    },
  },
  render: () => (
    <Stack gap={4}>
      <LeaderboardHeader currentPeriod="week" />
      <LeaderboardCard>
        <LeaderboardEmptyState />
      </LeaderboardCard>
    </Stack>
  ),
}

export const FewContributors: Story = {
  name: 'Few Contributors',
  parameters: {
    docs: {
      description: {
        story: 'Leaderboard with only a few contributors.',
      },
    },
  },
  render: () => (
    <Stack gap={4}>
      <LeaderboardHeader currentPeriod="week" />
      <LeaderboardCard>
        <LeaderboardList entries={mockLeaders.slice(0, 3)} currentUserId="other" />
      </LeaderboardCard>
    </Stack>
  ),
}

export const PeriodSelector: Story = {
  name: 'Period Selector Comparison',
  parameters: {
    docs: {
      description: {
        story: 'Shows the three period options: This Week, This Month, All Time.',
      },
    },
  },
  render: () => (
    <Stack gap={6}>
      <LeaderboardHeader currentPeriod="week" />
      <LeaderboardHeader currentPeriod="month" />
      <LeaderboardHeader currentPeriod="alltime" />
    </Stack>
  ),
}

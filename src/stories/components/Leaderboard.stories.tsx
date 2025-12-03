import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Avatar } from '@/app/(app)/(main)/leaderboard/_components/avatar'
import { LeaderboardHeader } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-header'
import { LeaderboardList } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-list'
import { LeaderboardFooter } from '@/app/(app)/(main)/leaderboard/_components/leaderboard-footer'
import { LeaderboardEmptyState } from '@/app/(app)/(main)/leaderboard/_components/empty-state'
import type { LeaderboardEntry } from '@/lib/db/queries/point-events'

// Mock data for stories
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

// ============================================
// Avatar Stories
// ============================================

const avatarMeta = {
  title: 'Components/Leaderboard/Avatar',
  component: Avatar,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Initials-based avatar for leaderboard entries. Generates consistent colors based on username.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Avatar>

export default avatarMeta
type AvatarStory = StoryObj<typeof avatarMeta>

export const AvatarSmall: AvatarStory = {
  args: {
    name: 'Sarah Chen',
    username: 'sarahchen',
    size: 'sm',
  },
}

export const AvatarMedium: AvatarStory = {
  args: {
    name: 'Mike Torres',
    username: 'miketorres',
    size: 'md',
  },
}

export const AvatarLarge: AvatarStory = {
  args: {
    name: 'Jen Kim',
    username: 'jenkim',
    size: 'lg',
  },
}

export const AvatarNoName: AvatarStory = {
  name: 'Fallback to Username',
  args: {
    name: null,
    username: 'anonymous123',
    size: 'md',
  },
}

export const AvatarVariants: AvatarStory = {
  name: 'Color Variants',
  render: () => (
    <div className="flex gap-3">
      {['alice', 'bob', 'charlie', 'diana', 'eve', 'frank'].map((username) => (
        <Avatar key={username} name={null} username={username} size="md" />
      ))}
    </div>
  ),
}

// ============================================
// LeaderboardList Stories
// ============================================

export const ListDefault: StoryObj = {
  name: 'List / Default',
  render: () => (
    <div className="max-w-xl rounded-lg border border-neutral-200 bg-white">
      <LeaderboardList entries={mockLeaders} currentUserId="other" />
    </div>
  ),
}

export const ListCurrentUserHighlighted: StoryObj = {
  name: 'List / Current User in List',
  render: () => (
    <div className="max-w-xl rounded-lg border border-neutral-200 bg-white">
      <LeaderboardList entries={mockLeaders} currentUserId={mockLeaders[4].userId} />
    </div>
  ),
}

export const ListCurrentUserIsFirst: StoryObj = {
  name: 'List / Current User is #1',
  render: () => (
    <div className="max-w-xl rounded-lg border border-neutral-200 bg-white">
      <LeaderboardList entries={mockLeaders} currentUserId={mockLeaders[0].userId} />
    </div>
  ),
}

export const ListFewEntries: StoryObj = {
  name: 'List / Only 3 Contributors',
  render: () => (
    <div className="max-w-xl rounded-lg border border-neutral-200 bg-white">
      <LeaderboardList entries={mockLeaders.slice(0, 3)} currentUserId="other" />
    </div>
  ),
}

// ============================================
// LeaderboardFooter Stories
// ============================================

export const FooterOutsideTop10: StoryObj = {
  name: 'Footer / User Outside Top 10',
  render: () => (
    <div className="max-w-xl rounded-lg border border-neutral-200 bg-white overflow-hidden">
      <LeaderboardFooter currentUser={mockCurrentUserOutside} />
    </div>
  ),
}

// ============================================
// Empty State Story
// ============================================

export const EmptyState: StoryObj = {
  render: () => (
    <div className="max-w-xl rounded-lg border border-neutral-200 bg-white">
      <LeaderboardEmptyState />
    </div>
  ),
}

// ============================================
// Full Leaderboard Composition
// ============================================

export const FullLeaderboard: StoryObj = {
  name: 'Full Leaderboard / Complete',
  parameters: {
    docs: {
      description: {
        story: 'Complete leaderboard with header, ranked list, and footer for users outside top 10.',
      },
    },
  },
  render: () => (
    <div className="max-w-xl mx-auto">
      <LeaderboardHeader currentPeriod="month" />
      <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <LeaderboardList entries={mockLeaders} currentUserId="other" />
        <LeaderboardFooter currentUser={mockCurrentUserOutside} />
      </div>
    </div>
  ),
}

export const FullLeaderboardUserInList: StoryObj = {
  name: 'Full Leaderboard / User in Top 10',
  render: () => (
    <div className="max-w-xl mx-auto">
      <LeaderboardHeader currentPeriod="week" />
      <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <LeaderboardList entries={mockLeaders} currentUserId={mockLeaders[6].userId} />
      </div>
    </div>
  ),
}

export const FullLeaderboardUserIsFirst: StoryObj = {
  name: 'Full Leaderboard / User is #1',
  render: () => (
    <div className="max-w-xl mx-auto">
      <LeaderboardHeader currentPeriod="alltime" />
      <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <LeaderboardList entries={mockLeaders} currentUserId={mockLeaders[0].userId} />
      </div>
    </div>
  ),
}

export const FullLeaderboardEmpty: StoryObj = {
  name: 'Full Leaderboard / Empty State',
  render: () => (
    <div className="max-w-xl mx-auto">
      <LeaderboardHeader currentPeriod="week" />
      <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <LeaderboardEmptyState />
      </div>
    </div>
  ),
}

export const FullLeaderboardFewContributors: StoryObj = {
  name: 'Full Leaderboard / Few Contributors',
  render: () => (
    <div className="max-w-xl mx-auto">
      <LeaderboardHeader currentPeriod="week" />
      <div className="mt-4 overflow-hidden rounded-lg border border-neutral-200 bg-white">
        <LeaderboardList entries={mockLeaders.slice(0, 3)} currentUserId="other" />
      </div>
    </div>
  ),
}

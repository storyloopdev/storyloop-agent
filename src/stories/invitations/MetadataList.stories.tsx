import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { MetadataList } from '@/app/(auth)/invitations/_components/metadata-list'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'
import {
  Calendar,
  User,
  Clock,
  Tag,
  GitBranch,
  Building2,
  Mail,
  MapPin,
  Link2,
  FileText,
} from 'lucide-react'

const meta = {
  title: 'Invitations/MetadataList',
  component: MetadataList,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Icon-based metadata list for displaying key-value information. Each item has an icon, optional label, and value. Useful for showing entity details and properties.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MetadataList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    items: [
      { icon: User, value: 'John Doe' },
      { icon: Mail, value: 'john@example.com' },
      { icon: Calendar, value: 'Joined Dec 2024' },
    ],
  },
}

export const WorkItemMetadata: Story = {
  args: {
    items: [
      { icon: Tag, value: 'User Story #1234' },
      { icon: User, value: 'Assigned to Jane Smith' },
      { icon: GitBranch, value: 'feature/auth-improvements' },
      { icon: Clock, value: 'Updated 2 hours ago' },
    ],
  },
}

export const WorkspaceDetails: Story = {
  args: {
    items: [
      { icon: Building2, value: 'Acme Corporation' },
      { icon: MapPin, value: 'San Francisco, CA' },
      { icon: Link2, value: 'acme-corp' },
      { icon: Calendar, value: 'Created Jan 2024' },
    ],
  },
}

export const SingleItem: Story = {
  args: {
    items: [{ icon: Calendar, value: 'Last synced: 5 minutes ago' }],
  },
}

export const WithReactNodeValues: Story = {
  args: {
    items: [
      { icon: User, value: <strong>John Doe</strong> },
      {
        icon: Link2,
        value: (
          <a href="#" className="text-blue-600 hover:underline">
            View profile
          </a>
        ),
      },
      {
        icon: Tag,
        value: (
          <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
            Active
          </span>
        ),
      },
    ],
  },
}

/**
 * MetadataList in a card context showing entity details.
 */
export const InCardContext: Story = {
  args: {
    items: [],
  },
  render: () => (
    <div className="w-96 rounded-lg border bg-card p-4">
      <Stack gap={4}>
        <Text variant="secondary">Work Item Details</Text>
        <MetadataList
          items={[
            { icon: FileText, value: 'Implement user authentication' },
            { icon: Tag, value: 'User Story #5678' },
            { icon: User, value: 'Jane Smith' },
            { icon: GitBranch, value: 'Sprint 42' },
            { icon: Clock, value: 'Due in 3 days' },
          ]}
        />
      </Stack>
    </div>
  ),
}

/**
 * Comparison of different item counts.
 */
export const ItemCounts: Story = {
  args: {
    items: [],
  },
  render: () => (
    <Stack gap={8}>
      <Stack gap={2}>
        <Text variant="muted">1 item</Text>
        <MetadataList items={[{ icon: User, value: 'Single item' }]} />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">3 items</Text>
        <MetadataList
          items={[
            { icon: User, value: 'First item' },
            { icon: Calendar, value: 'Second item' },
            { icon: Clock, value: 'Third item' },
          ]}
        />
      </Stack>
      <Stack gap={2}>
        <Text variant="muted">5+ items</Text>
        <MetadataList
          items={[
            { icon: User, value: 'Owner: John' },
            { icon: Building2, value: 'Org: Acme' },
            { icon: Tag, value: 'Type: Epic' },
            { icon: GitBranch, value: 'Sprint: 42' },
            { icon: Calendar, value: 'Due: Dec 15' },
            { icon: Clock, value: 'Updated: Today' },
          ]}
        />
      </Stack>
    </Stack>
  ),
}

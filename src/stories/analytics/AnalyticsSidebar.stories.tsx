import type { Meta, StoryObj } from '@storybook/react'
import { AnalyticsSidebar } from '@/app/(app)/(main)/analytics/_components/analytics-sidebar'
import { Sidebar, SidebarProvider } from '@/components/sidebar'

const meta: Meta<typeof AnalyticsSidebar> = {
  title: 'Analytics/AnalyticsSidebar',
  component: AnalyticsSidebar,
  decorators: [
    (Story) => (
      <div className="flex h-screen w-full bg-zinc-900">
        <SidebarProvider
          defaultOpen={true}
          style={{ '--sidebar-width': '18rem' } as React.CSSProperties}
        >
          <Sidebar side="right" className="border-l border-zinc-800">
            <Story />
          </Sidebar>
        </SidebarProvider>
      </div>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#18181b' },
      ],
    },
  },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof AnalyticsSidebar>

/**
 * Default state showing the analytics sidebar for a regular member.
 * Features the "Views" section with Workspace Overview, Personal Stats, and AI Insights,
 * plus the Time Period selector.
 */
export const Default: Story = {
  args: {
    isAdmin: false,
  },
}

/**
 * Admin view showing all navigation items including the Operations section.
 * Admins have access to the additional Operations view for monitoring system health.
 */
export const AdminView: Story = {
  args: {
    isAdmin: true,
  },
}

/**
 * Demonstrates the dark aesthetic with semantic icon colors:
 * - Blue (workspace)
 * - Purple (personal)
 * - Amber (insights)
 * - Cyan (operations - admin only)
 *
 * Each icon has a colored background and the active state features:
 * - Brand purple-blue left border (4px)
 * - Zinc-800 background
 * - Subtle shadow and ring effect on icon
 */
export const DarkPremiumAesthetic: Story = {
  args: {
    isAdmin: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'The unified Storyloop sidebar brand language features dark zinc colors (900/800), structured hierarchy with section labels, and semantic icon colors. Active items show a distinctive brand accent stripe on the left.',
      },
    },
  },
}

/**
 * Hover state demonstration: keyboard shortcuts appear on hover,
 * showing numbers 1-4 for quick navigation. The footer displays
 * "? for shortcuts" and "1-4 quick nav" hints.
 */
export const WithKeyboardShortcuts: Story = {
  args: {
    isAdmin: true,
  },
  parameters: {
    docs: {
      description: {
        story: 'Keyboard shortcuts are revealed on hover with dark styling (border-zinc-700, bg-zinc-800/50). Active items show shortcuts with brand-colored backgrounds.',
      },
    },
  },
}

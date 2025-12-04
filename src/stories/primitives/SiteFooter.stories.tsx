import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SiteFooter } from '@/components/site-footer'

const meta = {
  title: 'Components/SiteFooter',
  component: SiteFooter,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Site-wide footer with navigation links organized by category (Product, Support, Legal, Connect). Includes copyright and brand attribution.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof SiteFooter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {},
}

export const WithCustomClass: Story = {
  args: {
    className: 'bg-neutral-900 text-neutral-100',
  },
  parameters: {
    docs: {
      description: {
        story: 'Footer with custom background styling applied via className prop.',
      },
    },
  },
}

export const InPageContext: Story = {
  render: () => (
    <div className="flex min-h-[600px] flex-col">
      <main className="flex flex-1 items-center justify-center bg-neutral-50">
        <p className="text-muted-foreground">Page content area</p>
      </main>
      <SiteFooter />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story: 'Footer shown in context within a full-page layout structure.',
      },
    },
  },
}

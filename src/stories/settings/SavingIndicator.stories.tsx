import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SavingIndicator } from '@/app/(app)/settings/_components/saving-indicator'
import { Card, CardContent } from '@/components/card'
import { Heading } from '@/components/typography/heading'

const meta = {
  title: 'Settings/SavingIndicator',
  component: SavingIndicator,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Saving state indicator with position variants. Use inline (default) for document flow, or card for absolute positioning in top-right of cards.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isSaving: {
      control: 'boolean',
      description: 'Whether the save operation is in progress',
    },
    message: {
      control: 'text',
      description: 'Custom message to display (defaults to "Saving...")',
    },
    position: {
      control: 'select',
      options: ['inline', 'card'],
      description: 'Position variant: inline (default) or card (absolute top-right)',
    },
  },
  args: {
    isSaving: true,
    position: 'inline',
  },
} satisfies Meta<typeof SavingIndicator>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default saving indicator (visible when isSaving is true).
 */
export const Default: Story = {
  args: {
    isSaving: true,
  },
}

/**
 * Hidden state when not saving (returns null).
 */
export const NotSaving: Story = {
  args: {
    isSaving: false,
  },
  parameters: {
    docs: {
      description: {
        story: 'When isSaving is false, the component returns null and nothing is rendered.',
      },
    },
  },
}

/**
 * Custom message variant.
 */
export const CustomMessage: Story = {
  args: {
    isSaving: true,
    message: 'Updating configuration...',
  },
}

/**
 * Card position variant - indicator in top-right corner.
 * Parent CardContent must have `relative` positioning.
 */
export const CardPosition: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <Card className="w-[400px]">
      <CardContent className="relative pt-6 space-y-4">
        <SavingIndicator isSaving={true} position="card" />
        <Heading level="card">Review Fields</Heading>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2">
            <span className="text-sm">Title</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2">
            <span className="text-sm">Description</span>
          </div>
        </div>
      </CardContent>
    </Card>
  ),
}

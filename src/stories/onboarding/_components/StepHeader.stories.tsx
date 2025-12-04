import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StepHeader } from '@/app/(onboarding)/onboarding/_components/step-header'
import { Stack } from '@/components/layout'
import { Card, CardContent } from '@/components/card'

const meta = {
  title: 'Onboarding/StepHeader',
  component: StepHeader,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A step header component combining a numbered badge with title and description. Used in setup flows and configuration wizards.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    step: {
      control: { type: 'number', min: 1, max: 99 },
      description: 'The step number to display',
    },
    title: {
      control: 'text',
      description: 'The step title',
    },
    description: {
      control: 'text',
      description: 'The step description',
    },
  },
  args: {
    step: 1,
    title: 'Step Title',
    description: 'Description of what this step involves.',
  },
} satisfies Meta<typeof StepHeader>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default step header display.
 */
export const Default: Story = {
  args: {
    step: 1,
    title: 'Connect to Azure DevOps',
    description: 'Configure your organization, project, and authentication.',
  },
}

/**
 * Step headers in a vertical flow (typical usage in settings pages).
 */
export const VerticalFlow: Story = {
  parameters: {
    layout: 'padded',
  },
  render: () => (
    <Stack gap={6} className="w-[500px]">
      <Card>
        <CardContent className="pt-6">
          <StepHeader
            step={1}
            title="Connect to Azure DevOps"
            description="Configure your organization, project, and authentication."
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <StepHeader
            step={2}
            title="Review Fields"
            description="Choose up to 6 fields for reviewers to validate."
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <StepHeader
            step={3}
            title="Metadata Fields"
            description="Choose the fields reviewers see alongside each work item."
          />
        </CardContent>
      </Card>
    </Stack>
  ),
}

/**
 * Step header with longer description text.
 */
export const LongDescription: Story = {
  args: {
    step: 2,
    title: 'Configure Review Settings',
    description:
      'Set up how work items are presented to reviewers, including which fields to display and the order of presentation.',
  },
}

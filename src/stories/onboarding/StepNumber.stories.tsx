import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { StepNumber } from '@/app/(onboarding)/onboarding/_components/step-number'
import { StepHeader } from '@/app/(onboarding)/onboarding/_components/step-header'
import { Stack, Inline } from '@/components/layout'
import { Card, CardContent } from '@/components/card'

const meta = {
  title: 'Onboarding/StepNumber',
  component: StepNumber,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A numbered badge for indicating ordered steps in setup flows and configuration wizards.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    number: {
      control: { type: 'number', min: 1, max: 99 },
      description: 'The step number to display',
    },
  },
  args: {
    number: 1,
  },
} satisfies Meta<typeof StepNumber>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Default step number display.
 */
export const Default: Story = {
  args: {
    number: 1,
  },
}

/**
 * Multiple step numbers in sequence.
 */
export const Sequence: Story = {
  render: () => (
    <Inline gap={4}>
      <StepNumber number={1} />
      <StepNumber number={2} />
      <StepNumber number={3} />
    </Inline>
  ),
}

/**
 * Step numbers in a vertical flow (typical usage pattern).
 * Note: Prefer using StepHeader component which combines StepNumber with proper typography.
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
            title="First Step"
            description="Description of the first step in the process."
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <StepHeader
            step={2}
            title="Second Step"
            description="Description of the second step in the process."
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <StepHeader
            step={3}
            title="Third Step"
            description="Description of the third step in the process."
          />
        </CardContent>
      </Card>
    </Stack>
  ),
}

/**
 * Double-digit numbers are supported.
 */
export const DoubleDigit: Story = {
  render: () => (
    <Inline gap={4}>
      <StepNumber number={10} />
      <StepNumber number={11} />
      <StepNumber number={12} />
    </Inline>
  ),
}

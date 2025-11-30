import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SectionHeader } from '@/components/section-header'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Components/SectionHeader',
  component: SectionHeader,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Compact section headers for form groups and card sections. Uses h3 heading with smaller text.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    title: {
      control: 'text',
      description: 'Section title',
    },
    description: {
      control: 'text',
      description: 'Optional supporting text',
    },
  },
} satisfies Meta<typeof SectionHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    title: 'Connection Settings',
    description: 'Configure how the agent connects to Azure DevOps.',
  },
}

export const TitleOnly: Story = {
  args: {
    title: 'Advanced Options',
  },
}

export const LongDescription: Story = {
  args: {
    title: 'Sync Configuration',
    description:
      'Control how often work items are fetched and which fields are included in the sync process.',
  },
}

/**
 * Multiple section headers in a form context.
 */
export const FormSections: Story = {
  args: {
    title: 'Section',
  },
  render: () => (
    <Stack gap={6} className="max-w-md">
      <SectionHeader
        title="Organization"
        description="Your Azure DevOps organization details."
      />
      <SectionHeader
        title="Authentication"
        description="Personal access token for API calls."
      />
      <SectionHeader
        title="Sync Settings"
        description="Configure sync frequency and filters."
      />
    </Stack>
  ),
}

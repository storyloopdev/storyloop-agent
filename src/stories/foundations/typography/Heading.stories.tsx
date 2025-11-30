import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Heading } from '@/components/typography'
import { Stack } from '@/components/layout'

const meta = {
  title: 'Foundations/Typography/Heading',
  component: Heading,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Heading component for page and section titles. Automatically maps levels to semantic HTML elements (h1-h4).',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    level: {
      control: 'select',
      options: ['page', 'section', 'card', 'subsection'],
      description: 'The visual and semantic level of the heading',
    },
    as: {
      control: 'select',
      options: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      description: 'Override the default HTML element',
    },
  },
} satisfies Meta<typeof Heading>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    children: 'Default Heading',
    level: 'section',
  },
}

export const Page: Story = {
  args: {
    children: 'Page Heading',
    level: 'page',
  },
}

export const Section: Story = {
  args: {
    children: 'Section Heading',
    level: 'section',
  },
}

export const Card: Story = {
  args: {
    children: 'Card Heading',
    level: 'card',
  },
}

export const Subsection: Story = {
  args: {
    children: 'Subsection Heading',
    level: 'subsection',
  },
}

export const AllLevels: Story = {
  render: () => (
    <Stack gap={4}>
      <Heading level="page">Page Heading (h1, 2xl - 24px)</Heading>
      <Heading level="section">Section Heading (h2, xl - 20px)</Heading>
      <Heading level="card">Card Heading (h3, lg - 18px)</Heading>
      <Heading level="subsection">Subsection Heading (h4, base - 16px)</Heading>
    </Stack>
  ),
}

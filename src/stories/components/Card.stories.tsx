import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/card'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Stack } from '@/components/layout'
import { Text } from '@/components/typography'
import { Label } from '@/components/label'

const meta = {
  title: 'Components/Card',
  component: Card,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Container component for grouping related content. Composed of Header, Title, Description, Content, and Footer sub-components.',
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Card>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Card description goes here.</CardDescription>
      </CardHeader>
      <CardContent>
        <Text>Card content area for main body text or form fields.</Text>
      </CardContent>
    </Card>
  ),
}

export const WithFooter: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Settings</CardTitle>
        <CardDescription>Configure your preferences.</CardDescription>
      </CardHeader>
      <CardContent>
        <Input placeholder="Enter value..." />
      </CardContent>
      <CardFooter>
        <Button variant="outline">Cancel</Button>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  ),
}

export const SimpleContent: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardContent>
        <Text>A simple card with just content, no header or footer.</Text>
      </CardContent>
    </Card>
  ),
}

export const HeaderOnly: Story = {
  render: () => (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Quick Stats</CardTitle>
        <CardDescription>Last updated 5 minutes ago</CardDescription>
      </CardHeader>
    </Card>
  ),
}

export const FullExample: Story = {
  render: () => (
    <Card className="max-w-md">
      <CardHeader>
        <CardTitle>Azure DevOps Connection</CardTitle>
        <CardDescription>
          Configure your Azure DevOps organization and project settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Stack gap={4}>
          <Stack gap={2}>
            <Label>Organization</Label>
            <Input placeholder="your-organization" />
          </Stack>
          <Stack gap={2}>
            <Label>Project</Label>
            <Input placeholder="your-project" />
          </Stack>
        </Stack>
      </CardContent>
      <CardFooter>
        <Button variant="outline">Test Connection</Button>
        <Button>Save Changes</Button>
      </CardFooter>
    </Card>
  ),
}

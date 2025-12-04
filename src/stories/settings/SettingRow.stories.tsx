import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { SettingRow } from '@/components/setting-row'

const meta: Meta<typeof SettingRow> = {
  title: 'Components/SettingRow',
  component: SettingRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Reusable setting row for worker configurations. Uses subtle background instead of borders for a cleaner, less cluttered appearance. Designed for use inside WorkerCard settings panels.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isPending: {
      control: 'boolean',
      description: 'Shows loading spinner when true',
    },
  },
}

export default meta
type Story = StoryObj<typeof SettingRow>

// Mock SegmentedControl for stories
function MockSegmentedControl({ options, value }: { options: { value: string; label: string }[]; value: string }) {
  return (
    <div className="flex rounded-md border bg-muted/50 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          className={`px-3 py-1 text-xs rounded ${
            option.value === value ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export const Default: Story = {
  args: {
    label: 'Fetch interval',
    description: 'How often to pull work items from Azure DevOps',
    isPending: false,
  },
  render: (args) => (
    <div className="max-w-md">
      <SettingRow {...args}>
        <MockSegmentedControl
          options={[
            { value: '1h', label: '1h' },
            { value: '8h', label: '8h' },
            { value: '24h', label: '24h' },
          ]}
          value="8h"
        />
      </SettingRow>
    </div>
  ),
}

export const Pending: Story = {
  args: {
    label: 'Items per fetch',
    description: 'Maximum work items to pull each run',
    isPending: true,
  },
  render: (args) => (
    <div className="max-w-md">
      <SettingRow {...args}>
        <MockSegmentedControl
          options={[
            { value: '100', label: '100' },
            { value: '500', label: '500' },
            { value: '1000', label: '1000' },
          ]}
          value="500"
        />
      </SettingRow>
    </div>
  ),
}

export const FetcherSettings: Story = {
  render: () => (
    <div className="max-w-md space-y-2">
      <SettingRow
        label="Fetch interval"
        description="How often to pull work items from Azure DevOps"
      >
        <MockSegmentedControl
          options={[
            { value: '1h', label: '1h' },
            { value: '8h', label: '8h' },
            { value: '24h', label: '24h' },
          ]}
          value="8h"
        />
      </SettingRow>
      <SettingRow
        label="Items per fetch"
        description="Maximum work items to pull each run"
      >
        <MockSegmentedControl
          options={[
            { value: '100', label: '100' },
            { value: '500', label: '500' },
            { value: '1000', label: '1000' },
          ]}
          value="500"
        />
      </SettingRow>
    </div>
  ),
}

export const LoggerSettings: Story = {
  render: () => (
    <div className="max-w-md space-y-2">
      <SettingRow
        label="Log level"
        description="Minimum severity to capture"
      >
        <MockSegmentedControl
          options={[
            { value: 'debug', label: 'Debug' },
            { value: 'info', label: 'Info' },
            { value: 'warn', label: 'Warn' },
            { value: 'error', label: 'Error' },
          ]}
          value="info"
        />
      </SettingRow>
      <SettingRow
        label="Send interval"
        description="How often to send logs to backend"
      >
        <MockSegmentedControl
          options={[
            { value: '10s', label: '10s' },
            { value: '30s', label: '30s' },
            { value: '60s', label: '60s' },
          ]}
          value="30s"
        />
      </SettingRow>
    </div>
  ),
}

export const MaintainSettings: Story = {
  render: () => (
    <div className="max-w-md space-y-2">
      <SettingRow
        label="Retention"
        description="Days to keep completed tasks and logs"
      >
        <MockSegmentedControl
          options={[
            { value: '3d', label: '3d' },
            { value: '7d', label: '7d' },
            { value: '14d', label: '14d' },
          ]}
          value="7d"
        />
      </SettingRow>
      <SettingRow
        label="Run interval"
        description="How often to run cleanup"
      >
        <MockSegmentedControl
          options={[
            { value: '1h', label: '1h' },
            { value: '6h', label: '6h' },
            { value: '24h', label: '24h' },
          ]}
          value="6h"
        />
      </SettingRow>
    </div>
  ),
}

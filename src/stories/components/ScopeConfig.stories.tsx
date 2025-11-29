import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ScopeConfig } from '@/components/scope-config'

const meta = {
  title: 'Components/ScopeConfig',
  component: ScopeConfig,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Configuration panel for selecting an Azure DevOps area path to scope the workspace. Uses UNDER semantics to include child paths in WIQL queries. Only one path can be selected.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    selectedPath: {
      control: 'text',
      description: 'Currently selected area path',
    },
    isAdoConnected: {
      control: 'boolean',
      description: 'Whether ADO connection is configured',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the form is disabled',
    },
    error: {
      control: 'text',
      description: 'Error message to display',
    },
  },
  args: {
    selectedPath: null,
    isAdoConnected: true,
    disabled: false,
    error: null,
  },
  decorators: [
    (Story) => (
      <div className="w-[600px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ScopeConfig>

export default meta
type Story = StoryObj<typeof meta>

/**
 * ADO not connected - shows warning message prompting user to connect first.
 * Search is disabled until ADO connection is established.
 */
export const NotConnected: Story = {
  args: {
    selectedPath: null,
    isAdoConnected: false,
  },
}

/**
 * Empty state - ADO connected but no path selected yet.
 * Shows search input prompting user to find an area path.
 */
export const Empty: Story = {
  args: {
    selectedPath: null,
    isAdoConnected: true,
  },
}

/**
 * With selected path - shows the configured area path with remove button.
 * Search input is hidden when a path is already selected.
 */
export const WithSelectedPath: Story = {
  args: {
    selectedPath: 'MyProject\\Team Alpha\\Backend',
    isAdoConnected: true,
  },
}

/**
 * Deep path - demonstrates display of deeply nested area paths.
 * Shows truncation behavior for long paths.
 */
export const DeepPath: Story = {
  args: {
    selectedPath: 'MyProject\\Engineering\\Platform\\Core Services\\Authentication\\OAuth',
    isAdoConnected: true,
  },
}

/**
 * With error message - shows error state with message.
 * Can be used when API calls fail.
 */
export const WithError: Story = {
  args: {
    selectedPath: null,
    isAdoConnected: true,
    error: 'Failed to search area paths. Please check your connection.',
  },
}

/**
 * Error with selected path - shows error alongside existing selection.
 */
export const ErrorWithSelection: Story = {
  args: {
    selectedPath: 'MyProject\\Team Alpha',
    isAdoConnected: true,
    error: 'Failed to clear scope. Please try again.',
  },
}

/**
 * Disabled state - all controls are disabled.
 * Used when parent form is submitting or in read-only mode.
 */
export const Disabled: Story = {
  args: {
    selectedPath: 'MyProject\\Team Alpha\\Backend',
    isAdoConnected: true,
    disabled: true,
  },
}

/**
 * Root path - shows when top-level project path is selected.
 */
export const RootPath: Story = {
  args: {
    selectedPath: 'MyProject',
    isAdoConnected: true,
  },
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { ScopeConfig } from '@/app/(app)/settings/_components/scope-config'
import type { ScopeRule } from '@shared/scope-config'

// No-op callback for stories
const noop = () => {}

const meta = {
  title: 'Settings/ScopeConfig',
  component: ScopeConfig,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Configuration panel for managing Azure DevOps area path scope rules. Uses a sequential flow: search → select → confirm with operator choice. Supports multiple rules with EQUALS (exact match) or UNDER (includes children) operators.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    scopeRules: {
      control: 'object',
      description: 'Currently configured scope rules',
    },
    onRulesChange: {
      action: 'onRulesChange',
      description: 'Callback when rules change',
    },
    isAdoConnected: {
      control: 'boolean',
      description: 'Whether ADO connection is configured',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the form is disabled',
    },
    isSaving: {
      control: 'boolean',
      description: 'Whether a save operation is in progress',
    },
    error: {
      control: 'text',
      description: 'Error message to display',
    },
  },
  args: {
    scopeRules: [],
    onRulesChange: noop,
    isAdoConnected: true,
    disabled: false,
    isSaving: false,
    error: null,
  },
  decorators: [
    (Story) => (
      <div className="w-[500px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ScopeConfig>

export default meta
type Story = StoryObj<typeof meta>

const createRule = (path: string, operator: 'EQUALS' | 'UNDER', id?: string): ScopeRule => ({
  id: id || `rule_${path.replace(/\\/g, '_').toLowerCase()}`,
  path,
  operator,
})

/**
 * ADO not connected - shows warning message prompting user to connect first.
 * Search is disabled until ADO connection is established.
 */
export const NotConnected: Story = {
  args: {
    scopeRules: [],
    isAdoConnected: false,
  },
}

/**
 * Empty state - ADO connected but no rules configured yet.
 * Shows full-width search input for finding area paths.
 */
export const Empty: Story = {
  args: {
    scopeRules: [],
    isAdoConnected: true,
  },
}

/**
 * Single rule with UNDER operator - includes all child paths.
 */
export const SingleRuleUnder: Story = {
  args: {
    scopeRules: [createRule('MyProject\\Team Alpha\\Backend', 'UNDER')],
    isAdoConnected: true,
  },
}

/**
 * Single rule with EQUALS operator - exact match only.
 */
export const SingleRuleEquals: Story = {
  args: {
    scopeRules: [createRule('MyProject\\Team Alpha\\Backend', 'EQUALS')],
    isAdoConnected: true,
  },
}

/**
 * Multiple rules - demonstrates multiple area paths with different operators.
 */
export const MultipleRules: Story = {
  args: {
    scopeRules: [
      createRule('MyProject\\Team Alpha\\Backend', 'UNDER', 'rule_1'),
      createRule('MyProject\\Team Beta\\Frontend', 'EQUALS', 'rule_2'),
      createRule('MyProject\\Team Gamma', 'UNDER', 'rule_3'),
    ],
    isAdoConnected: true,
  },
}

/**
 * Deep path - demonstrates display of deeply nested area paths.
 */
export const DeepPath: Story = {
  args: {
    scopeRules: [createRule('MyProject\\Engineering\\Platform\\Core Services\\Authentication\\OAuth', 'UNDER')],
    isAdoConnected: true,
  },
}

/**
 * With error message - shows error state with message.
 */
export const WithError: Story = {
  args: {
    scopeRules: [],
    isAdoConnected: true,
    error: 'Failed to search area paths. Please check your connection.',
  },
}

/**
 * Error with existing rules - shows error alongside existing rules.
 */
export const ErrorWithRules: Story = {
  args: {
    scopeRules: [createRule('MyProject\\Team Alpha', 'UNDER')],
    isAdoConnected: true,
    error: 'Failed to remove scope rule. Please try again.',
  },
}

/**
 * Disabled state - all controls are disabled.
 */
export const Disabled: Story = {
  args: {
    scopeRules: [createRule('MyProject\\Team Alpha\\Backend', 'UNDER')],
    isAdoConnected: true,
    disabled: true,
  },
}

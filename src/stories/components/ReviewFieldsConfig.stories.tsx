import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { ReviewFieldsConfig } from '@/app/(app)/settings/_components/review-fields-config'
import type { ReviewFieldConfig } from '@shared/review-fields'

const meta = {
  title: 'Settings/ReviewFieldsConfig',
  component: ReviewFieldsConfig,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Configuration panel for selecting Azure DevOps fields to review. Supports search, selection of up to 5 fields, and priority ordering.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    isAdoConnected: {
      control: 'boolean',
      description: 'Whether ADO connection is configured',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the form is in a loading/saving state',
    },
    error: {
      control: 'text',
      description: 'Error message to display',
    },
  },
  // Default args for stories - render functions override these
  args: {
    selectedFields: [],
    onFieldsChange: () => {},
    isAdoConnected: true,
    disabled: false,
  },
} satisfies Meta<typeof ReviewFieldsConfig>

export default meta
type Story = StoryObj<typeof meta>

const sampleFields: ReviewFieldConfig[] = [
  {
    id: 'system_description',
    adoReferenceName: 'System.Description',
    label: 'Description',
    type: 'html',
    priority: 1,
  },
  {
    id: 'microsoft_vsts_common_acceptancecriteria',
    adoReferenceName: 'Microsoft.VSTS.Common.AcceptanceCriteria',
    label: 'Acceptance Criteria',
    type: 'html',
    priority: 2,
  },
]

/**
 * Empty state - no fields selected yet.
 * Shows instruction text prompting user to search for fields.
 */
export const Empty: Story = {
  render: function Render() {
    const [fields, setFields] = useState<ReviewFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <ReviewFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
        />
      </div>
    )
  },
}

/**
 * With selected fields - shows the list of configured fields with priority badges.
 */
export const WithFields: Story = {
  render: function Render() {
    const [fields, setFields] = useState<ReviewFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <ReviewFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
        />
      </div>
    )
  },
}

/**
 * ADO not connected - shows warning message and disables search.
 */
export const AdoNotConnected: Story = {
  render: function Render() {
    const [fields, setFields] = useState<ReviewFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <ReviewFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={false}
          disabled={false}
        />
      </div>
    )
  },
}

/**
 * With error message - shows error state with message.
 */
export const WithError: Story = {
  render: function Render() {
    const [fields, setFields] = useState<ReviewFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <ReviewFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
          error="Failed to save review fields configuration."
        />
      </div>
    )
  },
}

/**
 * Disabled state - all controls are disabled during save.
 */
export const Disabled: Story = {
  render: function Render() {
    const [fields, setFields] = useState<ReviewFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <ReviewFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={true}
        />
      </div>
    )
  },
}

/**
 * Maximum fields - shows that no more fields can be added when at limit (5).
 */
export const MaxFields: Story = {
  render: function Render() {
    const maxFields: ReviewFieldConfig[] = [
      { id: 'field_1', adoReferenceName: 'Custom.Field1', label: 'Custom Field 1', type: 'string', priority: 1 },
      { id: 'field_2', adoReferenceName: 'Custom.Field2', label: 'Custom Field 2', type: 'html', priority: 2 },
      { id: 'field_3', adoReferenceName: 'Custom.Field3', label: 'Custom Field 3', type: 'plainText', priority: 3 },
      { id: 'field_4', adoReferenceName: 'Custom.Field4', label: 'Custom Field 4', type: 'string', priority: 4 },
      { id: 'field_5', adoReferenceName: 'Custom.Field5', label: 'Custom Field 5', type: 'html', priority: 5 },
    ]
    const [fields, setFields] = useState<ReviewFieldConfig[]>(maxFields)
    return (
      <div className="w-[600px]">
        <ReviewFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
        />
      </div>
    )
  },
}

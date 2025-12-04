import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { MetadataFieldsConfig } from '@/components/metadata-fields-config'
import type { MetadataFieldConfig } from '@shared/metadata-fields'

const meta = {
  title: 'Components/Config/MetadataFieldsConfig',
  component: MetadataFieldsConfig,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Configuration panel for selecting Azure DevOps fields to display as metadata context during review. Supports search, selection of up to 5 fields, and priority ordering.',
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
      description: 'Whether the form is disabled',
    },
    isSaving: {
      control: 'boolean',
      description: 'Whether a save is in progress',
    },
    error: {
      control: 'text',
      description: 'Error message to display',
    },
  },
  args: {
    selectedFields: [],
    onFieldsChange: () => {},
    isAdoConnected: true,
    disabled: false,
    isSaving: false,
  },
} satisfies Meta<typeof MetadataFieldsConfig>

export default meta
type Story = StoryObj<typeof meta>

const sampleFields: MetadataFieldConfig[] = [
  {
    id: 'system_state',
    adoReferenceName: 'System.State',
    label: 'State',
    type: 'string',
    priority: 1,
  },
  {
    id: 'system_assignedto',
    adoReferenceName: 'System.AssignedTo',
    label: 'Assigned To',
    type: 'identity',
    priority: 2,
  },
  {
    id: 'system_iterationpath',
    adoReferenceName: 'System.IterationPath',
    label: 'Iteration Path',
    type: 'treePath',
    priority: 3,
  },
]

/**
 * Empty state - no fields selected yet.
 * Shows instruction text prompting user to search for fields.
 */
export const Empty: Story = {
  render: function Render() {
    const [fields, setFields] = useState<MetadataFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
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
    const [fields, setFields] = useState<MetadataFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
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
    const [fields, setFields] = useState<MetadataFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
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
    const [fields, setFields] = useState<MetadataFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
          error="Failed to save metadata fields configuration."
        />
      </div>
    )
  },
}

/**
 * Saving state - shows saving indicator and disables controls.
 */
export const Saving: Story = {
  render: function Render() {
    const [fields, setFields] = useState<MetadataFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
          isSaving={true}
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
    const maxFields: MetadataFieldConfig[] = [
      { id: 'system_state', adoReferenceName: 'System.State', label: 'State', type: 'string', priority: 1 },
      { id: 'system_assignedto', adoReferenceName: 'System.AssignedTo', label: 'Assigned To', type: 'identity', priority: 2 },
      { id: 'system_iterationpath', adoReferenceName: 'System.IterationPath', label: 'Iteration Path', type: 'treePath', priority: 3 },
      { id: 'system_areapath', adoReferenceName: 'System.AreaPath', label: 'Area Path', type: 'treePath', priority: 4 },
      { id: 'system_changeddate', adoReferenceName: 'System.ChangedDate', label: 'Changed Date', type: 'dateTime', priority: 5 },
    ]
    const [fields, setFields] = useState<MetadataFieldConfig[]>(maxFields)
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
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
 * Mixed field types - demonstrates various ADO field types for metadata.
 */
export const MixedFieldTypes: Story = {
  render: function Render() {
    const mixedFields: MetadataFieldConfig[] = [
      { id: 'system_id', adoReferenceName: 'System.Id', label: 'ID', type: 'integer', priority: 1 },
      { id: 'system_workitemtype', adoReferenceName: 'System.WorkItemType', label: 'Work Item Type', type: 'string', priority: 2 },
      { id: 'system_createddate', adoReferenceName: 'System.CreatedDate', label: 'Created Date', type: 'dateTime', priority: 3 },
      { id: 'system_assignedto', adoReferenceName: 'System.AssignedTo', label: 'Assigned To', type: 'identity', priority: 4 },
    ]
    const [fields, setFields] = useState<MetadataFieldConfig[]>(mixedFields)
    return (
      <div className="w-[600px]">
        <MetadataFieldsConfig
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          disabled={false}
        />
      </div>
    )
  },
}

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { FieldsConfig, type FieldsConfigVariant, type BaseFieldConfig, type BaseFieldSearchResult } from '@/app/(app)/settings/_components/fields-config'

// Sample variant configurations
const reviewVariant: FieldsConfigVariant = {
  title: 'Review Fields',
  description: 'Choose up to 5 Azure DevOps fields for reviewers to validate.',
  maxFields: 5,
  minSearchChars: 3,
  searchDebounceMs: 300,
  searchPlaceholder: 'Search Azure DevOps fields...',
  emptyMessage: 'No fields selected. Search below to add review fields.',
  adoNotConnectedMessage: 'Connect to Azure DevOps above to configure review fields.',
}

const metadataVariant: FieldsConfigVariant = {
  title: 'Metadata Fields',
  description: 'Choose up to 5 Azure DevOps fields to display as context during review.',
  maxFields: 5,
  minSearchChars: 3,
  searchDebounceMs: 300,
  searchPlaceholder: 'Search Azure DevOps fields...',
  emptyMessage: 'No fields selected. Search below to add metadata fields.',
  adoNotConnectedMessage: 'Connect to Azure DevOps above to configure metadata fields.',
}

// Sample search results for mock
const mockSearchResults: BaseFieldSearchResult[] = [
  { referenceName: 'System.Description', name: 'Description', type: 'html', description: 'The description of the work item.' },
  { referenceName: 'System.State', name: 'State', type: 'string', description: 'The current state of the work item.' },
  { referenceName: 'System.AssignedTo', name: 'Assigned To', type: 'identity', description: 'The person assigned to this work item.' },
  { referenceName: 'System.AreaPath', name: 'Area Path', type: 'treePath', description: 'The area path for the work item.' },
  { referenceName: 'System.IterationPath', name: 'Iteration Path', type: 'treePath', description: 'The iteration (sprint) path.' },
]

// Mock search function that returns sample results
const mockSearch = async (query: string): Promise<BaseFieldSearchResult[]> => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 300))
  return mockSearchResults.filter(r =>
    r.name.toLowerCase().includes(query.toLowerCase()) ||
    r.referenceName.toLowerCase().includes(query.toLowerCase())
  )
}

// Helper to generate field ID
const generateFieldId = (referenceName: string): string =>
  referenceName.toLowerCase().replace(/[^a-z0-9]+/g, '_')

// Helper to convert search result to field config
const resultToConfig = (result: BaseFieldSearchResult, existingFields: BaseFieldConfig[]): BaseFieldConfig => ({
  id: generateFieldId(result.referenceName),
  adoReferenceName: result.referenceName,
  label: result.name,
  type: result.type,
  priority: existingFields.length + 1,
})

const meta: Meta<typeof FieldsConfig> = {
  title: 'Settings/FieldsConfig',
  component: FieldsConfig,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Unified field configuration component. This is the base component used by ReviewFieldsConfig and MetadataFieldsConfig. It provides search, selection, and priority ordering for Azure DevOps fields.',
      },
    },
  },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof FieldsConfig>

const sampleFields: BaseFieldConfig[] = [
  { id: 'system_description', adoReferenceName: 'System.Description', label: 'Description', type: 'html', priority: 1 },
  { id: 'system_state', adoReferenceName: 'System.State', label: 'State', type: 'string', priority: 2 },
]

/**
 * Review Fields variant - shows the component configured for review field selection.
 */
export const ReviewFieldsVariant: Story = {
  render: function Render() {
    const [fields, setFields] = useState<BaseFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={reviewVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
        />
      </div>
    )
  },
}

/**
 * Metadata Fields variant - shows the component configured for metadata field selection.
 */
export const MetadataFieldsVariant: Story = {
  render: function Render() {
    const [fields, setFields] = useState<BaseFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={metadataVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
        />
      </div>
    )
  },
}

/**
 * With selected fields - shows the component with pre-selected fields.
 */
export const WithSelectedFields: Story = {
  render: function Render() {
    const [fields, setFields] = useState<BaseFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={reviewVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
        />
      </div>
    )
  },
}

/**
 * ADO Not Connected - shows warning state when ADO is not configured.
 */
export const AdoNotConnected: Story = {
  render: function Render() {
    const [fields, setFields] = useState<BaseFieldConfig[]>([])
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={reviewVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={false}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
        />
      </div>
    )
  },
}

/**
 * With Error - shows error state.
 */
export const WithError: Story = {
  render: function Render() {
    const [fields, setFields] = useState<BaseFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={reviewVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
          error="Failed to save field configuration. Please try again."
        />
      </div>
    )
  },
}

/**
 * Saving state - shows the component during save operation.
 */
export const Saving: Story = {
  render: function Render() {
    const [fields, setFields] = useState<BaseFieldConfig[]>(sampleFields)
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={reviewVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
          isSaving={true}
        />
      </div>
    )
  },
}

/**
 * Maximum fields reached - shows the state when 5 fields are selected.
 */
export const MaxFieldsReached: Story = {
  render: function Render() {
    const maxFields: BaseFieldConfig[] = [
      { id: 'field_1', adoReferenceName: 'System.Field1', label: 'Field 1', type: 'string', priority: 1 },
      { id: 'field_2', adoReferenceName: 'System.Field2', label: 'Field 2', type: 'string', priority: 2 },
      { id: 'field_3', adoReferenceName: 'System.Field3', label: 'Field 3', type: 'string', priority: 3 },
      { id: 'field_4', adoReferenceName: 'System.Field4', label: 'Field 4', type: 'string', priority: 4 },
      { id: 'field_5', adoReferenceName: 'System.Field5', label: 'Field 5', type: 'string', priority: 5 },
    ]
    const [fields, setFields] = useState<BaseFieldConfig[]>(maxFields)
    return (
      <div className="w-[600px]">
        <FieldsConfig
          variant={reviewVariant}
          selectedFields={fields}
          onFieldsChange={setFields}
          isAdoConnected={true}
          onSearch={mockSearch}
          resultToConfig={resultToConfig}
          generateFieldId={generateFieldId}
        />
      </div>
    )
  },
}

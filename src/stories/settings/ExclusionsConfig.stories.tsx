import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { useState } from 'react'
import { ExclusionsConfig } from '@/app/(app)/settings/_components/exclusions-config'
import type { ExclusionConfig } from '@shared/exclusions'
import type { ReviewFieldConfig } from '@shared/review-fields'

// Sample review fields (what the exclusions will reference)
const sampleReviewFields: ReviewFieldConfig[] = [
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
  {
    id: 'system_title',
    adoReferenceName: 'System.Title',
    label: 'Title',
    type: 'string',
    priority: 3,
  },
]

// Sample exclusions
const sampleExclusions: ExclusionConfig[] = [
  {
    id: 'is_empty_system_description_0',
    type: 'IS_EMPTY',
    fieldId: 'system_description',
    enabled: true,
  },
  {
    id: 'contains_microsoft_vsts_common_acceptancecriteria_1',
    type: 'CONTAINS',
    fieldId: 'microsoft_vsts_common_acceptancecriteria',
    enabled: true,
    params: { type: 'CONTAINS', text: 'TODO', caseSensitive: false },
  },
]

const meta: Meta<typeof ExclusionsConfig> = {
  title: 'Settings/ExclusionsConfig',
  component: ExclusionsConfig,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Exclusions configuration component. Allows users to build exclusion rules that filter candidates during review. Displays exclusions in "Field condition" format (e.g., "Description is empty").',
      },
    },
  },
  tags: ['autodocs'],
}

export default meta
type Story = StoryObj<typeof ExclusionsConfig>

/**
 * Empty state - no exclusions configured yet.
 * Shows the add form with Field and Condition dropdowns.
 */
export const Empty: Story = {
  render: function Render() {
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>([])
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={sampleReviewFields}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={true}
        />
      </div>
    )
  },
}

/**
 * With exclusions - shows multiple configured exclusions.
 * Each row displays "Field condition" format with X button to remove.
 */
export const WithExclusions: Story = {
  render: function Render() {
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>(sampleExclusions)
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={sampleReviewFields}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={true}
        />
      </div>
    )
  },
}

/**
 * ADO not connected - shows warning when ADO is not configured.
 */
export const AdoNotConnected: Story = {
  render: function Render() {
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>([])
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={[]}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={false}
        />
      </div>
    )
  },
}

/**
 * No fields configured - shows warning when no review fields are set up.
 */
export const NoFieldsConfigured: Story = {
  render: function Render() {
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>([])
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={[]}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={true}
        />
      </div>
    )
  },
}

/**
 * Saving state - shows component during save operation.
 * Form controls are disabled while saving.
 */
export const Saving: Story = {
  render: function Render() {
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>(sampleExclusions)
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={sampleReviewFields}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={true}
          isSaving={true}
        />
      </div>
    )
  },
}

/**
 * With error - shows error message.
 */
export const WithError: Story = {
  render: function Render() {
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>(sampleExclusions)
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={sampleReviewFields}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={true}
          error="Failed to save exclusions. Please try again."
        />
      </div>
    )
  },
}

/**
 * All exclusion types - demonstrates all available exclusion types.
 * - IS_EMPTY: "Field is empty"
 * - IS_NOT_EMPTY: "Field is not empty"
 * - CONTAINS: "Field contains "text""
 * - DOES_NOT_CONTAIN: "Field doesn't contain "text""
 */
export const AllExclusionTypes: Story = {
  render: function Render() {
    const allTypeExclusions: ExclusionConfig[] = [
      {
        id: 'is_empty_example',
        type: 'IS_EMPTY',
        fieldId: 'system_description',
        enabled: true,
      },
      {
        id: 'is_not_empty_example',
        type: 'IS_NOT_EMPTY',
        fieldId: 'system_title',
        enabled: true,
      },
      {
        id: 'contains_example',
        type: 'CONTAINS',
        fieldId: 'microsoft_vsts_common_acceptancecriteria',
        enabled: true,
        params: { type: 'CONTAINS', text: 'placeholder', caseSensitive: false },
      },
      {
        id: 'does_not_contain_example',
        type: 'DOES_NOT_CONTAIN',
        fieldId: 'system_description',
        enabled: true,
        params: { type: 'DOES_NOT_CONTAIN', text: 'must have', caseSensitive: true },
      },
    ]
    const [exclusions, setExclusions] = useState<ExclusionConfig[]>(allTypeExclusions)
    return (
      <div className="w-[600px]">
        <ExclusionsConfig
          reviewFields={sampleReviewFields}
          exclusions={exclusions}
          onExclusionsChange={setExclusions}
          isAdoConnected={true}
        />
      </div>
    )
  },
}

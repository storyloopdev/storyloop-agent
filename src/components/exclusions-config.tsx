'use client'

import { useState, useCallback } from 'react'
import { Plus, X } from 'lucide-react'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { InfoBox } from '@/components/info-box'
import { Text } from '@/components/typography/text'
import { Switch } from '@/components/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import {
  type ExclusionConfig,
  type ExclusionType,
  type ContainsParams,
  type DoesNotContainParams,
  createExclusion,
  DEFAULT_CASE_SENSITIVE,
} from '@shared/exclusions'
import type { ReviewFieldConfig } from '@shared/review-fields'

// ============================================================================
// TYPES
// ============================================================================

interface ExclusionsConfigProps {
  /** Currently configured review fields (to select from) */
  reviewFields: ReviewFieldConfig[]
  /** Current exclusions */
  exclusions: ExclusionConfig[]
  /** Callback when exclusions change */
  onExclusionsChange: (exclusions: ExclusionConfig[]) => void
  /** Whether ADO is connected */
  isAdoConnected: boolean
  /** Whether the form is disabled */
  disabled?: boolean
  /** Whether a save is in progress */
  isSaving?: boolean
  /** Error message to display */
  error?: string | null
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Gets a concise condition label for display
 */
function getConditionLabel(type: ExclusionType): string {
  switch (type) {
    case 'IS_EMPTY':
      return 'is empty'
    case 'IS_NOT_EMPTY':
      return 'is not empty'
    case 'CONTAINS':
      return 'contains'
    case 'DOES_NOT_CONTAIN':
      return "doesn't contain"
    default:
      return type
  }
}

/**
 * Formats exclusion for display: "Field condition [text]"
 */
function formatExclusionDisplay(exclusion: ExclusionConfig, fieldLabel: string): string {
  const condition = getConditionLabel(exclusion.type)

  if (exclusion.type === 'CONTAINS' || exclusion.type === 'DOES_NOT_CONTAIN') {
    const params = exclusion.params as ContainsParams | DoesNotContainParams
    return `${fieldLabel} ${condition} "${params.text}"`
  }

  return `${fieldLabel} ${condition}`
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * ExclusionsConfig - Exclusions Configuration Component
 *
 * Allows users to build exclusion rules that filter candidates during review.
 * Exclusions are field-scoped and evaluated at review-time.
 *
 * Must be client because:
 * - Uses useState for form state
 * - Handles user interactions (select, input, click)
 */
export function ExclusionsConfig({
  reviewFields,
  exclusions,
  onExclusionsChange,
  isAdoConnected,
  disabled = false,
  isSaving = false,
  error,
}: ExclusionsConfigProps) {
  // New exclusion form state
  const [newExclusionFieldId, setNewExclusionFieldId] = useState<string>('')
  const [newExclusionType, setNewExclusionType] = useState<ExclusionType>('IS_EMPTY')
  const [containsText, setContainsText] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(DEFAULT_CASE_SENSITIVE)

  const isTextBasedType = newExclusionType === 'CONTAINS' || newExclusionType === 'DOES_NOT_CONTAIN'

  const handleAddExclusion = useCallback(() => {
    if (!newExclusionFieldId) return

    // For text-based exclusions, require text
    if (isTextBasedType && !containsText.trim()) return

    const newExclusion = createExclusion(
      newExclusionType,
      newExclusionFieldId,
      exclusions,
      isTextBasedType ? { text: containsText.trim(), caseSensitive } : undefined
    )

    onExclusionsChange([...exclusions, newExclusion])

    // Reset form
    setNewExclusionFieldId('')
    setContainsText('')
    setCaseSensitive(DEFAULT_CASE_SENSITIVE)
  }, [
    newExclusionType,
    newExclusionFieldId,
    containsText,
    caseSensitive,
    exclusions,
    onExclusionsChange,
    isTextBasedType,
  ])

  const handleRemoveExclusion = useCallback(
    (exclusionId: string) => {
      onExclusionsChange(exclusions.filter((e) => e.id !== exclusionId))
    },
    [exclusions, onExclusionsChange]
  )

  const canAddExclusion =
    isAdoConnected &&
    newExclusionFieldId &&
    (!isTextBasedType || containsText.trim().length > 0)

  // Get field label from ID
  const getFieldLabel = (fieldId: string): string => {
    const field = reviewFields.find((f) => f.id === fieldId)
    return field?.label ?? fieldId
  }

  return (
    <div className="space-y-4">
      {/* ADO connection required warning */}
      {!isAdoConnected && (
        <InfoBox variant="warning" showIcon>
          Connect to Azure DevOps above to configure exclusions.
        </InfoBox>
      )}

      {/* No fields configured warning */}
      {isAdoConnected && reviewFields.length === 0 && (
        <InfoBox variant="warning" showIcon>
          Configure review fields above before adding exclusions.
        </InfoBox>
      )}

      {/* Add new exclusion form - shown first when ADO connected */}
      {isAdoConnected && reviewFields.length > 0 && (
        <div className="space-y-3 max-w-md">
          <div className="grid grid-cols-2 gap-3">
            {/* Field selector - first */}
            <div>
              <Label htmlFor="exclusion-field" className="text-xs text-muted-foreground mb-1 block">
                Field
              </Label>
              <Select
                value={newExclusionFieldId}
                onValueChange={setNewExclusionFieldId}
                disabled={disabled || isSaving}
              >
                <SelectTrigger id="exclusion-field" className="w-full">
                  <SelectValue placeholder="Select field..." />
                </SelectTrigger>
                <SelectContent>
                  {reviewFields.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Condition selector - second */}
            <div>
              <Label htmlFor="exclusion-type" className="text-xs text-muted-foreground mb-1 block">
                Condition
              </Label>
              <Select
                value={newExclusionType}
                onValueChange={(v) => setNewExclusionType(v as ExclusionType)}
                disabled={disabled || isSaving}
              >
                <SelectTrigger id="exclusion-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IS_EMPTY">is empty</SelectItem>
                  <SelectItem value="IS_NOT_EMPTY">is not empty</SelectItem>
                  <SelectItem value="CONTAINS">contains</SelectItem>
                  <SelectItem value="DOES_NOT_CONTAIN">doesn't contain</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Text input for CONTAINS/DOES_NOT_CONTAIN */}
          {isTextBasedType && (
            <div className="space-y-2">
              <div>
                <Label htmlFor="contains-text" className="text-xs text-muted-foreground mb-1 block">
                  Text to {newExclusionType === 'CONTAINS' ? 'find' : 'check for'}
                </Label>
                <Input
                  id="contains-text"
                  value={containsText}
                  onChange={(e) => setContainsText(e.target.value)}
                  placeholder="Enter text..."
                  disabled={disabled || isSaving}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="case-sensitive"
                  checked={caseSensitive}
                  onCheckedChange={setCaseSensitive}
                  disabled={disabled || isSaving}
                />
                <Label htmlFor="case-sensitive" className="text-xs text-muted-foreground cursor-pointer">
                  Case sensitive
                </Label>
              </div>
            </div>
          )}

          <Button
            type="button"
            onClick={handleAddExclusion}
            disabled={!canAddExclusion || disabled || isSaving}
            size="sm"
            variant="secondary"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Exclusion
          </Button>
        </div>
      )}

      {/* Existing exclusions list - shown below add form */}
      {exclusions.length > 0 && (
        <div className="space-y-2">
          {exclusions.map((exclusion) => (
            <ExclusionRow
              key={exclusion.id}
              exclusion={exclusion}
              fieldLabel={getFieldLabel(exclusion.fieldId)}
              onRemove={() => handleRemoveExclusion(exclusion.id)}
              disabled={disabled || isSaving}
            />
          ))}
        </div>
      )}

      {/* Error display */}
      {error && (
        <InfoBox variant="error" showIcon>
          {error}
        </InfoBox>
      )}
    </div>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface ExclusionRowProps {
  exclusion: ExclusionConfig
  fieldLabel: string
  onRemove: () => void
  disabled?: boolean
}

function ExclusionRow({ exclusion, fieldLabel, onRemove, disabled }: ExclusionRowProps) {
  const displayText = formatExclusionDisplay(exclusion, fieldLabel)

  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md">
      <Text variant="strong" as="div" className="truncate">
        {displayText}
      </Text>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove exclusion: ${displayText}`}
        className="shrink-0 ml-2"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}

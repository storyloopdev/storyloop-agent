'use client'

import { useMemo, useState, useEffect, useCallback } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { X, Search, Loader2 } from 'lucide-react'
import type { AdoConfiguration } from '@/lib/db/types/settings.types'
import type { ReviewFieldConfig, ADOFieldSearchResult } from '@shared/review-fields'
import type { MetadataFieldConfig } from '@shared/metadata-fields'
import type { ExclusionConfig } from '@shared/exclusions'
import type { ScopeRule } from '@shared/scope-config'
import type { WorkItemTypeRule } from '@shared/work-item-type-config'
import { validateMetadataFields } from '@shared/metadata-fields'

import { Button } from '@/components/button'
import { Card, CardContent, CardFooter } from '@/components/card'
import { Input } from '@/components/input'
import { InfoBox } from '@/components/info-box'
import { Label } from '@/components/label'
import { ExclusionsConfig } from '@/components/exclusions-config'
import { MetadataFieldsConfig } from '@/components/metadata-fields-config'
import { RetryableError } from '@/components/retryable-error'
import { RevealableInput } from '@/components/revealable-input'
import { SavingIndicator } from '@/components/saving-indicator'
import { ScopeConfig } from '@/components/scope-config'
import { StepHeader } from '@/components/step-header'
import { WorkItemTypeConfig } from '@/components/work-item-type-config'
import { Text } from '@/components/typography/text'
import {
  MAX_REVIEW_FIELDS,
  MIN_SEARCH_CHARS,
  SEARCH_DEBOUNCE_MS,
  generateFieldId,
} from '@shared/review-fields'
import {
  updateConnection,
  testConnection,
  updateReviewFieldsAction,
  updateMetadataFieldsAction,
  updateExclusionsAction,
  updateWorkItemTypeRulesAction,
  updateScopeRulesAction,
  searchAdoFieldsAction,
} from '../actions'

// Azure DevOps field limits
const MAX_ORG_LENGTH = 50
const MAX_PROJECT_LENGTH = 64
const MAX_SEARCH_LENGTH = 50

interface ADOConfigTabProps {
  config: AdoConfiguration | null
  initialWorkItemTypeRules: WorkItemTypeRule[]
  initialScopeRules: ScopeRule[]
  initialReviewFields: ReviewFieldConfig[]
  initialMetadataFields: MetadataFieldConfig[]
  initialExclusions: ExclusionConfig[]
}

/**
 * ADOConfigTab - Azure DevOps Configuration Client Component
 *
 * Must be client because:
 * - Uses useState for form inputs and UI state
 * - Uses useAction for server action invocation with loading states
 * - Uses useEffect for debounced search
 * - Uses useCallback for memoized handlers
 */
export default function ADOConfigTab({ config, initialWorkItemTypeRules, initialScopeRules, initialReviewFields, initialMetadataFields, initialExclusions }: ADOConfigTabProps) {
  // Connection state
  const [organization, setOrganization] = useState(config?.organization || '')
  const [project, setProject] = useState(config?.project || '')
  const [patToken, setPatToken] = useState('')
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  // Work item type rules state
  const [workItemTypeRules, setWorkItemTypeRules] = useState<WorkItemTypeRule[]>(initialWorkItemTypeRules)

  // Scope state - now using scope rules
  const [scopeRules, setScopeRules] = useState<ScopeRule[]>(initialScopeRules)

  // Review fields state
  const [reviewFields, setReviewFields] = useState<ReviewFieldConfig[]>(initialReviewFields)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<ADOFieldSearchResult[]>([])
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [reviewFieldsError, setReviewFieldsError] = useState<string | null>(null)

  // Metadata state (now using JSONB structure)
  const [metadataFields, setMetadataFields] = useState<MetadataFieldConfig[]>(initialMetadataFields)
  const [metadataError, setMetadataError] = useState<string | null>(null)

  // Exclusions state
  const [exclusions, setExclusions] = useState<ExclusionConfig[]>(initialExclusions)
  const [exclusionsError, setExclusionsError] = useState<string | null>(null)

  const organizationChanged = config ? organization !== config.organization : organization.length > 0
  const projectChanged = config ? project !== config.project : project.length > 0
  const isAdoConnected = !!config

  // Actions
  const { execute, status, result } = useAction(updateConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      }
    },
  })

  const { execute: executeTest, status: testStatus } = useAction(testConnection, {
    onSuccess: ({ data }) => {
      if (data?.success) {
        setTestResult({
          success: true,
          message: data.message || 'Connection successful.',
        })
      }
    },
    onError: ({ error }) => {
      setTestResult({
        success: false,
        message: error.serverError || 'Connection test failed.',
      })
    },
  })

  const { execute: executeUpdateReviewFields, status: reviewFieldsStatus } = useAction(updateReviewFieldsAction, {
    onSuccess: () => {
      setReviewFieldsError(null)
    },
    onError: ({ error }) => {
      setReviewFieldsError(error.serverError || 'Failed to save review fields.')
    },
  })

  const { execute: executeUpdateMetadataFields, status: metadataFieldsStatus } = useAction(updateMetadataFieldsAction, {
    onSuccess: () => {
      setMetadataError(null)
    },
    onError: ({ error }) => {
      setMetadataError(error.serverError || 'Failed to save metadata fields.')
    },
  })

  const { execute: executeUpdateExclusions, status: exclusionsStatus } = useAction(updateExclusionsAction, {
    onSuccess: () => {
      setExclusionsError(null)
    },
    onError: ({ error }) => {
      setExclusionsError(error.serverError || 'Failed to save exclusions.')
    },
  })

  // Work item type rules action
  const [workItemTypeRulesError, setWorkItemTypeRulesError] = useState<string | null>(null)
  const { execute: executeUpdateWorkItemTypeRules, status: workItemTypeRulesStatus } = useAction(updateWorkItemTypeRulesAction, {
    onSuccess: () => {
      setWorkItemTypeRulesError(null)
    },
    onError: ({ error }) => {
      setWorkItemTypeRulesError(error.serverError || 'Failed to save work item types.')
    },
  })

  // Scope rules action
  const [scopeRulesError, setScopeRulesError] = useState<string | null>(null)
  const { execute: executeUpdateScopeRules, status: scopeRulesStatus } = useAction(updateScopeRulesAction, {
    onSuccess: () => {
      setScopeRulesError(null)
    },
    onError: ({ error }) => {
      setScopeRulesError(error.serverError || 'Failed to save scope rules.')
    },
  })

  // Handle metadata fields change (from MetadataFieldsConfig component)
  const handleMetadataFieldsChange = useCallback(
    (fields: MetadataFieldConfig[]) => {
      setMetadataFields(fields)
      setMetadataError(null)
      // Auto-save
      executeUpdateMetadataFields({ metadataFields: fields })
    },
    [executeUpdateMetadataFields]
  )

  // Handle exclusions change (from ExclusionsConfig component)
  const handleExclusionsChange = useCallback(
    (newExclusions: ExclusionConfig[]) => {
      setExclusions(newExclusions)
      setExclusionsError(null)
      // Auto-save
      executeUpdateExclusions({ exclusions: newExclusions })
    },
    [executeUpdateExclusions]
  )

  // Handle work item type rules change (from WorkItemTypeConfig component)
  const handleWorkItemTypeRulesChange = useCallback(
    (rules: WorkItemTypeRule[]) => {
      setWorkItemTypeRules(rules)
      setWorkItemTypeRulesError(null)
      // Auto-save
      executeUpdateWorkItemTypeRules({ rules })
    },
    [executeUpdateWorkItemTypeRules]
  )

  // Handle scope rules change (from ScopeConfig component)
  const handleScopeRulesChange = useCallback(
    (rules: ScopeRule[]) => {
      setScopeRules(rules)
      setScopeRulesError(null)
      // Auto-save
      executeUpdateScopeRules({ rules })
    },
    [executeUpdateScopeRules]
  )

  const { execute: searchFields, status: searchStatus } = useAction(searchAdoFieldsAction, {
    onSuccess: ({ data }) => {
      if (data) {
        setSearchResults(data)
      }
    },
    onError: () => {
      setSearchResults([])
    },
  })

  const isSearching = searchStatus === 'executing'

  // Debounced search effect
  useEffect(() => {
    if (!isAdoConnected || searchQuery.length < MIN_SEARCH_CHARS) {
      return
    }

    const timer = setTimeout(() => {
      searchFields({ query: searchQuery })
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [searchQuery, isAdoConnected, searchFields])

  // Clear results when query becomes too short (derived from state)
  const effectiveSearchResults = searchQuery.length >= MIN_SEARCH_CHARS ? searchResults : []

  const handleAddField = useCallback(
    (result: ADOFieldSearchResult) => {
      if (reviewFields.length >= MAX_REVIEW_FIELDS) return

      const fieldId = generateFieldId(result.referenceName)
      if (reviewFields.some((f) => f.id === fieldId)) return

      const newField: ReviewFieldConfig = {
        id: fieldId,
        adoReferenceName: result.referenceName,
        label: result.name,
        type: result.type.toLowerCase() as 'string' | 'html' | 'plainText',
        priority: reviewFields.length + 1,
      }

      const updatedFields = [...reviewFields, newField]
      setReviewFields(updatedFields)
      setSearchQuery('')
      setSearchResults([])

      // Auto-save
      executeUpdateReviewFields({ reviewFields: updatedFields })
    },
    [reviewFields, executeUpdateReviewFields]
  )

  const handleRemoveField = useCallback(
    (fieldId: string) => {
      const updated = reviewFields.filter((f) => f.id !== fieldId)
      const recalculated = updated.map((field, index) => ({
        ...field,
        priority: index + 1,
      }))
      setReviewFields(recalculated)

      // Auto-save
      executeUpdateReviewFields({ reviewFields: recalculated })
    },
    [reviewFields, executeUpdateReviewFields]
  )


  const handleTest = () => {
    setTestResult(null)
    executeTest({
      organization,
      project,
      ...(patToken ? { patToken } : {}),
    })
  }

  const handleSaveConnection = () => {
    if (!config && !patToken) {
      setTestResult({
        success: false,
        message: 'Enter your PAT token to configure Azure DevOps.',
      })
      return
    }

    if ((organizationChanged || projectChanged) && !patToken) {
      setTestResult({
        success: false,
        message: 'Enter a new PAT token when changing organization or project.',
      })
      return
    }

    execute({
      organization,
      project,
      patToken: patToken || undefined,
      // Note: metadata fields are now saved separately via updateMetadataFieldsAction
    })
  }

  const isConnectionSaving = status === 'executing'
  const isReviewFieldsSaving = reviewFieldsStatus === 'executing'
  const isMetadataSaving = metadataFieldsStatus === 'executing'
  const isExclusionsSaving = exclusionsStatus === 'executing'
  const isWorkItemTypeRulesSaving = workItemTypeRulesStatus === 'executing'
  const isScopeRulesSaving = scopeRulesStatus === 'executing'
  const isTesting = testStatus === 'executing'

  // Retry handlers for failed saves
  const handleRetryReviewFields = useCallback(() => {
    setReviewFieldsError(null)
    executeUpdateReviewFields({ reviewFields })
  }, [reviewFields, executeUpdateReviewFields])

  const handleRetryMetadataFields = useCallback(() => {
    setMetadataError(null)
    executeUpdateMetadataFields({ metadataFields })
  }, [metadataFields, executeUpdateMetadataFields])

  // Check if we can add more metadata fields
  const MAX_METADATA_FIELDS = 5

  const hasConnectionChanges =
    organization !== (config?.organization || '') ||
    project !== (config?.project || '') ||
    patToken !== ''

  const canAddMoreFields = reviewFields.length < MAX_REVIEW_FIELDS
  const showSearchResults = isSearchFocused && effectiveSearchResults.length > 0

  return (
    <div className="space-y-6">
      {/* Step 1: Connection */}
      <Card id="connection" className="scroll-mt-20">
        <CardContent className="pt-6 space-y-4">
          <StepHeader
            step={1}
            title="Connect to Azure DevOps"
            description="Configure your organization, project, and authentication."
          />

          <div className="space-y-4 pl-9">
            {/* Organization - sized for typical org names (~15-25 chars) */}
            <div className="space-y-2">
              <Label htmlFor="organization">
                Organization <span className="text-red-500">*</span>
              </Label>
              <Input
                id="organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="your-organization"
                disabled={isConnectionSaving}
                className="max-w-xs"
                maxLength={MAX_ORG_LENGTH}
                autoComplete="off"
              />
              <Text variant="help">
                From https://dev.azure.com/<span className="font-medium">your-org</span>
              </Text>
            </div>

            {/* Project - sized for typical project names (~15-25 chars) */}
            <div className="space-y-2">
              <Label htmlFor="project">
                Project <span className="text-red-500">*</span>
              </Label>
              <Input
                id="project"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                placeholder="MyProject"
                disabled={isConnectionSaving}
                className="max-w-xs"
                maxLength={MAX_PROJECT_LENGTH}
                autoComplete="off"
              />
            </div>

            {/* PAT Token - wider for long tokens, but masked so visual cue less critical */}
            <div className="max-w-sm">
              <RevealableInput
                id="patToken"
                label="Personal access token"
                value={patToken}
                onChange={(event) => setPatToken(event.target.value)}
                placeholder="••••••••••"
                helpText={`Work Items (Read) scope.${config ? ' Leave blank to keep saved token.' : ''}`}
                disabled={isConnectionSaving}
                required
                isConfigured={!!config?.pat_token_encrypted}
              />
            </div>

            {testResult && (
              <InfoBox variant={testResult.success ? 'success' : 'error'} showIcon className="max-w-sm">
                {testResult.message}
              </InfoBox>
            )}

            {result.serverError && (
              <InfoBox variant="error" showIcon className="max-w-sm">
                {result.serverError}
              </InfoBox>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTest}
            disabled={isTesting || isConnectionSaving || !organization || !project || (!patToken && !config)}
          >
            {isTesting ? 'Testing…' : 'Test connection'}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSaveConnection}
            disabled={isConnectionSaving || isTesting || !organization || !project || !hasConnectionChanges}
          >
            {isConnectionSaving ? 'Saving…' : 'Save'}
          </Button>
        </CardFooter>
      </Card>

      {/* Step 2: Scope (Work Item Types + Area Paths) */}
      <Card id="scope" className="scroll-mt-20">
        <CardContent className="relative pt-6 space-y-6">
          <SavingIndicator isSaving={isWorkItemTypeRulesSaving || isScopeRulesSaving} position="card" />
          <StepHeader
            step={2}
            title="Scope"
            description="Define which work items to include in reviews by type and area path."
          />

          <div className="space-y-6 pl-9">
            {/* Work Item Types */}
            <div className="space-y-3">
              <Label>Work item types</Label>
              <WorkItemTypeConfig
                workItemTypeRules={workItemTypeRules}
                onRulesChange={handleWorkItemTypeRulesChange}
                isAdoConnected={isAdoConnected}
                disabled={false}
                isSaving={isWorkItemTypeRulesSaving}
                error={workItemTypeRulesError}
              />
            </div>

            {/* Area Paths */}
            <div className="space-y-3">
              <Label>Area paths</Label>
              <ScopeConfig
                scopeRules={scopeRules}
                onRulesChange={handleScopeRulesChange}
                isAdoConnected={isAdoConnected}
                disabled={false}
                isSaving={isScopeRulesSaving}
                error={scopeRulesError}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Step 3: Exclusions */}
      <Card id="exclusions" className="scroll-mt-20">
        <CardContent className="relative pt-6 space-y-4">
          <SavingIndicator isSaving={isExclusionsSaving} position="card" />
          <StepHeader
            step={3}
            title="Exclusions"
            description="Skip candidates that don't meet quality criteria during review."
          />

          <div className="space-y-4 pl-9">
            <ExclusionsConfig
              reviewFields={reviewFields}
              exclusions={exclusions}
              onExclusionsChange={handleExclusionsChange}
              isAdoConnected={isAdoConnected}
              disabled={false}
              isSaving={isExclusionsSaving}
              error={exclusionsError}
            />
          </div>
        </CardContent>
      </Card>

      {/* Step 4: Review Fields */}
      <Card id="review-fields" className="scroll-mt-20">
        <CardContent className="relative pt-6 space-y-4">
          <SavingIndicator isSaving={isReviewFieldsSaving} position="card" />
          <StepHeader
            step={4}
            title="Review Fields"
            description={`Choose up to ${MAX_REVIEW_FIELDS} fields for reviewers.`}
          />

          <div className="space-y-4 pl-9">
            {!isAdoConnected && (
              <InfoBox variant="warning" showIcon>
                Connect to Azure DevOps above to configure review fields.
              </InfoBox>
            )}

            {/* Search input - shown first so selected fields appear below */}
            {canAddMoreFields && isAdoConnected && (
              <div className="relative max-w-md">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="field-search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => {
                      setTimeout(() => setIsSearchFocused(false), 200)
                    }}
                    placeholder="Search Azure DevOps fields..."
                    className="pl-10"
                    disabled={isReviewFieldsSaving}
                    autoComplete="off"
                    maxLength={MAX_SEARCH_LENGTH}
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                  )}
                </div>
                {searchQuery.length > 0 && searchQuery.length < MIN_SEARCH_CHARS && (
                  <Text variant="help" className="mt-1">
                    Type at least {MIN_SEARCH_CHARS} characters to search
                  </Text>
                )}

                {/* Search results dropdown */}
                {showSearchResults && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-64 overflow-auto rounded-md border bg-popover shadow-md">
                    <ul className="py-1" role="listbox">
                      {effectiveSearchResults.map((result) => {
                        const isSelected = reviewFields.some(
                          (f) => f.id === generateFieldId(result.referenceName)
                        )

                        return (
                          <li key={result.referenceName}>
                            <button
                              type="button"
                              className={`w-full px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed ${
                                isSelected ? 'opacity-50' : ''
                              }`}
                              onClick={() => !isSelected && handleAddField(result)}
                              disabled={isSelected || isReviewFieldsSaving}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="font-medium truncate">{result.name}</div>
                                  <div className="text-xs text-muted-foreground truncate">{result.referenceName}</div>
                                </div>
                                <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">
                                  {result.type}
                                </span>
                              </div>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Selected fields list - shown below search */}
            {reviewFields.length > 0 && (
              <div className="space-y-2">
                {reviewFields.map((field) => (
                  <div
                    key={field.id}
                    className="flex items-center justify-between rounded-lg border bg-muted/50 px-3 py-2 max-w-md"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/10 text-xs font-medium text-primary">
                        {field.priority}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{field.label}</div>
                        <div className="text-xs text-muted-foreground truncate">{field.adoReferenceName}</div>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveField(field.id)}
                      disabled={isReviewFieldsSaving}
                      aria-label={`Remove ${field.label}`}
                      className="shrink-0 ml-2"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {reviewFieldsError && (
              <RetryableError
                message={reviewFieldsError}
                onRetry={handleRetryReviewFields}
                isRetrying={isReviewFieldsSaving}
                className="max-w-md"
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Step 5: Metadata Fields */}
      <Card id="metadata-fields" className="scroll-mt-20">
        <CardContent className="relative pt-6 space-y-4">
          <SavingIndicator isSaving={isMetadataSaving} position="card" />
          <StepHeader
            step={5}
            title="Metadata Fields"
            description="Choose up to 5 Azure DevOps fields to display as context during review."
          />

          <div className="space-y-4 pl-9">
            <MetadataFieldsConfig
              selectedFields={metadataFields}
              onFieldsChange={handleMetadataFieldsChange}
              isAdoConnected={isAdoConnected}
              disabled={false}
              isSaving={isMetadataSaving}
              error={metadataError}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

'use client'

import { useState, useCallback } from 'react'
import { useAction } from 'next-safe-action/hooks'
import type { ScopeRule } from '@shared/scope-config'
import type { WorkItemTypeRule } from '@shared/work-item-type-config'

import { SavingIndicator } from '@/app/(app)/settings/_components/saving-indicator'
import { ScopeConfig } from '@/app/(app)/settings/_components/scope-config'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'
import { SettingsRow } from '@/app/(app)/settings/_components/settings-row'
import { WorkItemTypeConfig } from '@/app/(app)/settings/_components/work-item-type-config'
import { updateWorkItemTypeRulesAction, updateScopeRulesAction } from '../../../actions'

interface ScopeSettingsProps {
  isConnected: boolean
  initialWorkItemTypeRules: WorkItemTypeRule[]
  initialScopeRules: ScopeRule[]
}

export function ScopeSettings({
  isConnected,
  initialWorkItemTypeRules,
  initialScopeRules,
}: ScopeSettingsProps) {
  const [workItemTypeRules, setWorkItemTypeRules] = useState<WorkItemTypeRule[]>(initialWorkItemTypeRules)
  const [scopeRules, setScopeRules] = useState<ScopeRule[]>(initialScopeRules)

  // Work item type rules
  const [workItemTypeRulesError, setWorkItemTypeRulesError] = useState<string | null>(null)
  const { execute: executeUpdateWorkItemTypeRules, status: workItemTypeRulesStatus } = useAction(
    updateWorkItemTypeRulesAction,
    {
      onSuccess: () => setWorkItemTypeRulesError(null),
      onError: ({ error }) => setWorkItemTypeRulesError(error.serverError || 'Failed to save work item types.'),
    }
  )

  // Scope rules
  const [scopeRulesError, setScopeRulesError] = useState<string | null>(null)
  const { execute: executeUpdateScopeRules, status: scopeRulesStatus } = useAction(updateScopeRulesAction, {
    onSuccess: () => setScopeRulesError(null),
    onError: ({ error }) => setScopeRulesError(error.serverError || 'Failed to save scope rules.'),
  })

  const handleWorkItemTypeRulesChange = useCallback(
    (rules: WorkItemTypeRule[]) => {
      setWorkItemTypeRules(rules)
      setWorkItemTypeRulesError(null)
      executeUpdateWorkItemTypeRules({ rules })
    },
    [executeUpdateWorkItemTypeRules]
  )

  const handleScopeRulesChange = useCallback(
    (rules: ScopeRule[]) => {
      setScopeRules(rules)
      setScopeRulesError(null)
      executeUpdateScopeRules({ rules })
    },
    [executeUpdateScopeRules]
  )

  const isWorkItemTypeRulesSaving = workItemTypeRulesStatus === 'executing'
  const isScopeRulesSaving = scopeRulesStatus === 'executing'

  return (
    <SettingsCard>
      <div className="relative">
        <SavingIndicator isSaving={isWorkItemTypeRulesSaving || isScopeRulesSaving} position="card" />

        <SettingsRow label="Work item types" fullWidth>
          <WorkItemTypeConfig
            workItemTypeRules={workItemTypeRules}
            onRulesChange={handleWorkItemTypeRulesChange}
            isAdoConnected={isConnected}
            disabled={false}
            isSaving={isWorkItemTypeRulesSaving}
            error={workItemTypeRulesError}
          />
        </SettingsRow>

        <SettingsRow label="Area paths" fullWidth>
          <ScopeConfig
            scopeRules={scopeRules}
            onRulesChange={handleScopeRulesChange}
            isAdoConnected={isConnected}
            disabled={false}
            isSaving={isScopeRulesSaving}
            error={scopeRulesError}
          />
        </SettingsRow>
      </div>
    </SettingsCard>
  )
}

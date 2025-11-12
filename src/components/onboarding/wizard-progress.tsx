'use client'

import { Check } from 'lucide-react'
import { cn } from '@shared/utils'
import type { SetupStep } from '@/lib/onboarding/types'

interface WizardProgressProps {
  steps: SetupStep[]
  currentStepId: string
  completedStepIds: string[]
}

export function WizardProgress({ steps, currentStepId, completedStepIds }: WizardProgressProps) {
  const completedSet = new Set(completedStepIds)
  const requiredSteps = steps.filter((step) => step.required)
  const completedRequired = requiredSteps.filter((step) => completedSet.has(step.id)).length
  const progress = requiredSteps.length > 0 ? (completedRequired / requiredSteps.length) * 100 : 100

  return (
    <div className="mb-8">
      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-neutral-600 mb-2">
          <span>
            {completedRequired} of {requiredSteps.length} required steps complete
          </span>
          <span className="font-medium">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 w-full bg-neutral-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2 flex-wrap">
        {steps.map((step, index) => {
          const isCompleted = completedSet.has(step.id)
          const isCurrent = step.id === currentStepId
          const isRequired = step.required

          return (
            <div
              key={step.id}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors',
                isCurrent && 'bg-blue-50 border border-blue-200',
                isCompleted && !isCurrent && 'bg-neutral-50',
                !isCompleted && !isCurrent && 'bg-white border border-neutral-200'
              )}
            >
              {isCompleted ? (
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600">
                  <Check className="h-3 w-3 text-white" />
                </div>
              ) : (
                <div
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs font-medium',
                    isCurrent
                      ? 'bg-blue-600 text-white'
                      : 'bg-neutral-200 text-neutral-600'
                  )}
                >
                  {index + 1}
                </div>
              )}
              <span
                className={cn(
                  'font-medium',
                  isCurrent ? 'text-blue-900' : isCompleted ? 'text-neutral-700' : 'text-neutral-600'
                )}
              >
                {step.title}
              </span>
              {isRequired && (
                <span className="text-xs text-neutral-500 ml-1">Required</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}


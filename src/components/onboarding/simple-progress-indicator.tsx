'use client'

interface SimpleProgressIndicatorProps {
  currentStep: number
  totalSteps: number
  stepLabels?: string[]
}

export function SimpleProgressIndicator({
  currentStep,
  totalSteps,
  stepLabels = []
}: SimpleProgressIndicatorProps) {
  return (
    <div
      className="mb-8 flex items-center justify-center gap-2"
      role="group"
      aria-label={`Setup progress: Step ${currentStep} of ${totalSteps}`}
    >
      {Array.from({ length: totalSteps }, (_, index) => {
        const stepNumber = index + 1
        const isCompleted = stepNumber < currentStep
        const isCurrent = stepNumber === currentStep
        const isPending = stepNumber > currentStep
        const label = stepLabels[index] || `Step ${stepNumber}`

        return (
          <div key={stepNumber} className="flex items-center gap-2">
            {index > 0 && (
              <div className="h-px w-12 bg-neutral-200" aria-hidden="true" />
            )}
            <div
              className={
                isCompleted
                  ? 'flex h-8 w-8 items-center justify-center rounded-full border-2 border-neutral-300 bg-neutral-100 text-sm font-medium text-neutral-600'
                  : isCurrent
                    ? 'flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium text-white'
                    : 'flex h-8 w-8 items-center justify-center rounded-full border-2 border-neutral-300 bg-white text-sm font-medium text-neutral-400'
              }
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={
                isCompleted
                  ? `${label} (completed)`
                  : isCurrent
                    ? `${label} (current)`
                    : label
              }
            >
              {stepNumber}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * InteractiveDemo - Client Component
 *
 * Must be client: uses useState for demo state machine (initial → rejected → suggested → approved).
 */
'use client'

import { useState } from 'react'
import { Button } from '@/components/button'
import { Check, X, Sparkles, RotateCcw } from 'lucide-react'
import { cn } from '@shared/utils'
import { Card, CardContent, CardFooter } from '@/components/card'

type DemoState = 'initial' | 'rejected' | 'suggested' | 'approved'

const originalContent = {
  field: 'Title',
  value: 'As a user, do the thing',
}

const suggestedContent = {
  value:
    'As a product manager, I want to export analytics reports to PDF so that I can share insights with stakeholders offline',
}

// Kbd component matching the real one
function Kbd({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <kbd
      className={cn(
        'pointer-events-none inline-flex select-none items-center rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground opacity-50',
        className
      )}
    >
      {children}
    </kbd>
  )
}

// Field pill matching the real one
function FieldPill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border/60 bg-muted px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
      {label}
    </span>
  )
}

export function InteractiveDemo() {
  const [state, setState] = useState<DemoState>('initial')

  const handleLike = () => {
    if (state === 'suggested') {
      setState('approved')
    }
  }

  const handleNope = () => {
    if (state === 'initial') {
      setState('rejected')
      // Animate to suggested state
      setTimeout(() => setState('suggested'), 1500)
    }
  }

  const handleReset = () => {
    setState('initial')
  }

  const currentContent =
    state === 'suggested' || state === 'approved'
      ? suggestedContent.value
      : originalContent.value

  return (
    <div className="relative mx-auto w-full max-w-2xl">
      {/* Card matching real review interface */}
      <Card
        className={cn(
          'border-border/40 bg-card transition-all duration-500',
          state === 'approved' && 'border-green-500/50',
          state === 'suggested' && 'border-brand/50',
          state === 'rejected' && 'border-destructive/50'
        )}
      >
        <CardContent className="space-y-8 p-10">
          {/* Field pill centered */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <FieldPill label={originalContent.field} />
            {(state === 'suggested' || state === 'approved') && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.3em] text-brand">
                <Sparkles className="size-3" />
                Suggestion
              </span>
            )}
            {state === 'approved' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-green-500/30 bg-green-500/5 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.3em] text-green-500">
                <Check className="size-3" />
                Approved
              </span>
            )}
          </div>

          {/* Content in muted box - matching real UI */}
          <div className="relative min-h-[100px] rounded-xl border border-border bg-muted/30 p-6 md:p-8">
            {/* Original/Suggested content */}
            <div
              className={cn(
                'transition-all duration-500',
                state === 'rejected' && 'opacity-0'
              )}
            >
              <p className="text-foreground">{currentContent}</p>
            </div>

            {/* Analyzing state overlay */}
            <div
              className={cn(
                'absolute inset-0 flex items-center justify-center rounded-xl bg-muted/80 transition-all duration-300',
                state === 'rejected'
                  ? 'opacity-100'
                  : 'pointer-events-none opacity-0'
              )}
            >
              <div className="flex items-center gap-3 text-muted-foreground">
                <Sparkles className="size-5 animate-pulse text-brand" />
                <span>AI analysing...</span>
              </div>
            </div>
          </div>
        </CardContent>

        {/* Actions matching real vote controls */}
        <CardFooter className="justify-center gap-4 border-t border-border/50 bg-muted/20 p-6">
          {state === 'approved' ? (
            <Button variant="outline" size="lg" onClick={handleReset}>
              <RotateCcw className="size-4" />
              Try Again
            </Button>
          ) : (
            <>
              {/* Nope button - matching real UI */}
              <Button
                variant="outline"
                size="lg"
                onClick={handleNope}
                disabled={state === 'rejected' || state === 'suggested'}
                className={cn(
                  'min-w-[140px] justify-between transition-all hover:border-destructive/50 hover:bg-destructive/5',
                  state === 'rejected' && 'border-destructive/50 text-destructive'
                )}
              >
                <span className="flex items-center gap-2">
                  <X className="size-4" />
                  <span>Nope</span>
                </span>
                <Kbd className="hidden sm:inline-flex">←</Kbd>
              </Button>

              {/* Like button - matching real UI */}
              <Button
                size="lg"
                onClick={handleLike}
                disabled={state === 'initial' || state === 'rejected'}
                className="min-w-[140px] justify-between transition-all hover:scale-[1.01]"
              >
                <span className="flex items-center gap-2">
                  <Check className="size-4" />
                  <span>Like</span>
                </span>
                <Kbd className="hidden sm:inline-flex">→</Kbd>
              </Button>
            </>
          )}
        </CardFooter>
      </Card>

      {/* Instructions */}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {state === 'initial' && (
          <>
            Click <strong>Nope</strong> to see AI suggestions in action
          </>
        )}
        {state === 'rejected' && 'Generating improvement...'}
        {state === 'suggested' && (
          <>
            Click <strong>Like</strong> to approve the suggestion
          </>
        )}
        {state === 'approved' && (
          <>Suggestion approved and ready to apply to Azure DevOps</>
        )}
      </p>
    </div>
  )
}

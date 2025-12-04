'use client'

import * as React from 'react'
import { useState } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { CheckCircle, Copy, Terminal } from 'lucide-react'

import { cn } from '@shared/utils'
import { COPY_FEEDBACK_DURATION_MS } from '@/lib/constants'
import { Button } from '@/components/button'

const codeBlockVariants = cva('rounded-lg overflow-hidden', {
  variants: {
    variant: {
      dark: 'bg-neutral-900 shadow-sm',
      light: 'bg-muted border border-border',
    },
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    variant: 'dark',
    size: 'default',
  },
})

export interface CodeBlockProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof codeBlockVariants> {
  /** The code content to display */
  code: string
  /** Optional title/label for the header */
  title?: string
  /** Show copy button */
  copyable?: boolean
  /** Maximum height for scrollable content */
  maxHeight?: string
}

const CodeBlock = React.forwardRef<HTMLDivElement, CodeBlockProps>(
  (
    {
      className,
      variant = 'dark',
      size = 'default',
      code,
      title,
      copyable = true,
      maxHeight,
      ...props
    },
    ref
  ) => {
    const [copied, setCopied] = useState(false)
    const isDark = variant === 'dark'
    const isCompact = size === 'compact'

    const handleCopy = () => {
      navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    }

    return (
      <div
        ref={ref}
        data-slot="code-block"
        className={cn(codeBlockVariants({ variant, size, className }))}
        {...props}
      >
        {(title || copyable) && (
          <div
            className={cn(
              'flex items-center justify-between px-4 py-2 border-b',
              isDark
                ? 'bg-neutral-800 border-neutral-700'
                : 'bg-muted/50 border-border'
            )}
          >
            <div className="flex items-center gap-2">
              <Terminal
                className={cn(
                  'h-4 w-4',
                  isDark ? 'text-neutral-400' : 'text-muted-foreground'
                )}
              />
              {title && (
                <span
                  className={cn(
                    'font-medium',
                    isCompact ? 'text-xs' : 'text-sm',
                    isDark ? 'text-neutral-300' : 'text-foreground'
                  )}
                >
                  {title}
                </span>
              )}
            </div>
            {copyable && (
              <Button
                size="sm"
                variant="ghost"
                className={cn(
                  isCompact ? 'h-7 px-2' : 'h-8 px-3',
                  isDark
                    ? 'text-neutral-400 hover:text-neutral-100 hover:bg-neutral-700'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
                onClick={handleCopy}
                aria-label={isCompact ? (copied ? 'Copied' : 'Copy code') : undefined}
              >
                {copied ? (
                  <>
                    <CheckCircle className={cn(isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4', !isCompact && 'mr-2')} />
                    {!isCompact && <span className="text-sm">Copied</span>}
                  </>
                ) : (
                  <>
                    <Copy className={cn(isCompact ? 'h-3.5 w-3.5' : 'h-4 w-4', !isCompact && 'mr-2')} />
                    {!isCompact && <span className="text-sm">Copy</span>}
                  </>
                )}
              </Button>
            )}
          </div>
        )}
        <pre
          className={cn(
            'p-4 overflow-x-auto',
            isCompact ? 'text-xs' : 'text-sm',
            isDark ? 'text-neutral-100' : 'text-foreground',
            maxHeight && 'overflow-y-auto'
          )}
          style={maxHeight ? { maxHeight } : undefined}
        >
          <code>{code}</code>
        </pre>
      </div>
    )
  }
)
CodeBlock.displayName = 'CodeBlock'

export { CodeBlock, codeBlockVariants }

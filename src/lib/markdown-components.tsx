import type { Components } from 'react-markdown'
import { cn } from '@shared/utils'

type MarkdownVariant = 'default' | 'compact'

/**
 * Get markdown component styling for react-markdown.
 *
 * @param variant - 'default' for full-size content, 'compact' for sidebars/context panels
 * @returns Components object for react-markdown
 *
 * @example
 * ```tsx
 * <ReactMarkdown components={getMarkdownComponents('default')}>
 *   {content}
 * </ReactMarkdown>
 * ```
 */
export function getMarkdownComponents(variant: MarkdownVariant = 'default'): Components {
  const isCompact = variant === 'compact'

  return {
    p: ({ children, ...rest }) => (
      <p
        {...rest}
        className={cn(
          'break-words text-neutral-700 dark:text-neutral-300',
          isCompact ? 'leading-relaxed' : 'mb-4 text-base leading-relaxed last:mb-0'
        )}
      >
        {children}
      </p>
    ),

    strong: ({ children, ...rest }) => (
      <strong
        {...rest}
        className={cn(
          'font-semibold',
          isCompact
            ? 'text-neutral-700 dark:text-neutral-200'
            : 'text-neutral-900 dark:text-neutral-100'
        )}
      >
        {children}
      </strong>
    ),

    em: ({ children, ...rest }) => (
      <em
        {...rest}
        className={cn('italic', isCompact && 'text-neutral-600 dark:text-neutral-300')}
      >
        {children}
      </em>
    ),

    ul: ({ children, ...rest }) => (
      <ul
        {...rest}
        className={cn(
          'list-disc text-neutral-700 dark:text-neutral-300',
          isCompact
            ? 'space-y-2 pl-4 marker:text-neutral-400'
            : 'mb-4 space-y-1 pl-6 text-base leading-relaxed last:mb-0'
        )}
      >
        {children}
      </ul>
    ),

    ol: ({ children, ...rest }) => (
      <ol
        {...rest}
        className={cn(
          'list-decimal text-neutral-700 dark:text-neutral-300',
          isCompact
            ? 'space-y-2 pl-4'
            : 'mb-4 space-y-1 pl-6 text-base leading-relaxed last:mb-0'
        )}
      >
        {children}
      </ol>
    ),

    li: ({ children, ...rest }) => (
      <li {...rest} className={isCompact ? 'list-disc' : undefined}>
        {children}
      </li>
    ),

    code: ({ children, className, ...rest }) => (
      <code
        {...rest}
        className={cn(
          'break-all rounded font-mono',
          isCompact
            ? 'bg-neutral-200/70 px-1 py-0.5 text-xs dark:bg-neutral-800/70'
            : 'bg-neutral-100 px-1.5 py-0.5 text-sm text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200',
          className
        )}
      >
        {children}
      </code>
    ),

    pre: ({ children, ...rest }) => (
      <pre
        {...rest}
        className="mb-4 overflow-x-auto rounded-lg bg-neutral-900 p-4 text-sm last:mb-0 dark:bg-neutral-950"
      >
        {children}
      </pre>
    ),

    hr: () => <hr className="my-6 border-t border-neutral-200 dark:border-neutral-800" />,

    h1: ({ children, ...rest }) => (
      <h1
        {...rest}
        className="mb-4 text-2xl font-bold text-neutral-900 dark:text-neutral-100"
      >
        {children}
      </h1>
    ),

    h2: ({ children, ...rest }) => (
      <h2
        {...rest}
        className="mb-3 text-xl font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {children}
      </h2>
    ),

    h3: ({ children, ...rest }) => (
      <h3
        {...rest}
        className="mb-2 text-lg font-semibold text-neutral-900 dark:text-neutral-100"
      >
        {children}
      </h3>
    ),

    blockquote: ({ children, ...rest }) => (
      <blockquote
        {...rest}
        className="mb-4 border-l-4 border-neutral-300 pl-4 italic text-neutral-600 last:mb-0 dark:border-neutral-700 dark:text-neutral-400"
      >
        {children}
      </blockquote>
    ),
  }
}

/**
 * Default markdown components for full-size content areas.
 * Use this for main content like descriptions, acceptance criteria, etc.
 */
export const defaultMarkdownComponents = getMarkdownComponents('default')

/**
 * Compact markdown components for sidebars and context panels.
 * Smaller text, tighter spacing.
 */
export const compactMarkdownComponents = getMarkdownComponents('compact')

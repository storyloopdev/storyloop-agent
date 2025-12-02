'use client'

import { useState, useTransition, useRef } from 'react'
import { Send } from 'lucide-react'
import { cn } from '@shared/utils'
import { addComment } from '../actions'
import type { CommentData } from './comment-list'

interface CommentInputProps {
  candidateId: string
  dynamicFieldId: string
  fieldLabel: string
  onCommentAdded: (comment: CommentData) => void
  currentUserName: string
}

const MAX_CHARS = 200

export function CommentInput({
  candidateId,
  dynamicFieldId,
  fieldLabel,
  onCommentAdded,
  currentUserName,
}: CommentInputProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [content, setContent] = useState('')
  const [isPending, startTransition] = useTransition()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const charCount = content.length
  const isOverWarning = charCount >= 180
  const isAtLimit = charCount >= MAX_CHARS

  const handleSubmit = () => {
    if (!content.trim() || isPending) return

    startTransition(async () => {
      const result = await addComment({
        candidateId,
        dynamicFieldId,
        content: content.trim(),
      })

      if (result?.data?.comment) {
        onCommentAdded({
          id: result.data.comment.id,
          content: result.data.comment.content,
          dynamicFieldId: result.data.comment.dynamic_field_id,
          fieldLabel,
          authorName: currentUserName,
          createdAt: result.data.comment.created_at,
        })
        setContent('')
        setIsExpanded(false)
      }
    })
  }

  const handleCancel = () => {
    setContent('')
    setIsExpanded(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleSubmit()
    }
    if (e.key === 'Escape') {
      handleCancel()
    }
  }

  // Collapsed state - subtle ghost trigger
  if (!isExpanded) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsExpanded(true)
          setTimeout(() => textareaRef.current?.focus(), 0)
        }}
        className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted-foreground/50 transition-colors hover:bg-muted/30 hover:text-muted-foreground/70"
      >
        Add a comment...
      </button>
    )
  }

  // Expanded state - borderless textarea with inline send
  return (
    <div className="relative">
      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value.slice(0, MAX_CHARS))}
        onKeyDown={handleKeyDown}
        onBlur={(e) => {
          // Only collapse if clicking outside (not on send button)
          if (!e.relatedTarget?.closest('[data-comment-submit]')) {
            if (!content.trim()) {
              handleCancel()
            }
          }
        }}
        placeholder={`Comment on ${fieldLabel.toLowerCase()}...`}
        className="min-h-[80px] w-full resize-none rounded-lg bg-muted/30 px-3 py-2.5 pr-20 text-sm placeholder:text-muted-foreground/40 focus:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-ring/20 transition-colors"
        disabled={isPending}
        autoFocus
      />
      <div className="absolute bottom-2.5 right-3 flex items-center gap-2">
        <span
          className={cn(
            'text-[10px] transition-colors',
            isAtLimit
              ? 'text-destructive'
              : isOverWarning
                ? 'text-amber-500'
                : 'text-muted-foreground/40'
          )}
        >
          {charCount}/{MAX_CHARS}
        </span>
        <button
          type="button"
          data-comment-submit
          onClick={handleSubmit}
          disabled={!content.trim() || isPending}
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-md transition-all',
            content.trim() && !isPending
              ? 'text-muted-foreground hover:bg-muted hover:text-foreground'
              : 'text-muted-foreground/30 cursor-not-allowed'
          )}
        >
          <Send className={cn('h-3.5 w-3.5', isPending && 'animate-pulse')} />
        </button>
      </div>
    </div>
  )
}

import { formatCommentTime } from '@/lib/utils/date-formatting'

interface CommentItemProps {
  content: string
  fieldLabel: string | null
  authorName: string
  createdAt: string
}

export function CommentItem({ content, fieldLabel, authorName, createdAt }: CommentItemProps) {
  return (
    <article className="group">
      <div className="flex items-start gap-2">
        {fieldLabel && (
          <span className="mt-0.5 shrink-0 inline-flex items-center rounded-full bg-muted/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-muted-foreground/70">
            {fieldLabel}
          </span>
        )}
        <p className="text-sm leading-relaxed text-muted-foreground">
          {content}
        </p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground/50">
        {authorName} · {formatCommentTime(createdAt)}
      </p>
    </article>
  )
}

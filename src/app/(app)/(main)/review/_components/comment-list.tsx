import { CommentItem } from './comment-item'

export interface CommentData {
  id: string
  content: string
  dynamicFieldId: string | null
  fieldLabel: string | null
  authorName: string
  createdAt: string
}

interface CommentListProps {
  comments: CommentData[]
}

export function CommentList({ comments }: CommentListProps) {
  if (comments.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          content={comment.content}
          fieldLabel={comment.fieldLabel}
          authorName={comment.authorName}
          createdAt={comment.createdAt}
        />
      ))}
    </div>
  )
}

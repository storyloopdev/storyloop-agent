'use client'

import { useState } from 'react'
import { CommentInput } from './comment-input'
import { CommentList, type CommentData } from './comment-list'

interface CommentsSectionProps {
  candidateId: string
  dynamicFieldId: string
  fieldLabel: string
  initialComments: CommentData[]
  currentUserName: string
}

export function CommentsSection({
  candidateId,
  dynamicFieldId,
  fieldLabel,
  initialComments,
  currentUserName,
}: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentData[]>(initialComments)

  const handleCommentAdded = (comment: CommentData) => {
    setComments((prev) => [comment, ...prev])
  }

  return (
    <div className="w-full space-y-4 pt-2">
      <CommentInput
        candidateId={candidateId}
        dynamicFieldId={dynamicFieldId}
        fieldLabel={fieldLabel}
        onCommentAdded={handleCommentAdded}
        currentUserName={currentUserName}
      />
      {comments.length > 0 && <CommentList comments={comments} />}
    </div>
  )
}

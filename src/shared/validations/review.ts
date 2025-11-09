import { z } from 'zod'

export const VoteSchema = z.object({
  candidateId: z.string().cuid('Invalid candidate ID'),
  field: z.enum(['TITLE', 'DESCRIPTION', 'ACCEPTANCE_CRITERIA']),
  resolution: z.enum(['YES', 'NO']),
})

export type VoteInput = z.infer<typeof VoteSchema>

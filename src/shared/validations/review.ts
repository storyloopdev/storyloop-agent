import { z } from 'zod'

export const VoteSchema = z.object({
  candidateId: z.string().cuid('Invalid candidate ID'),
  dynamicFieldId: z.string().min(1, 'Field ID is required'),
  resolution: z.enum(['YES', 'NO']),
})

export type VoteInput = z.infer<typeof VoteSchema>

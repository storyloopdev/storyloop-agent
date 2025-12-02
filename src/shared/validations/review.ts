import { z } from 'zod'

export const VoteSchema = z.object({
  candidateId: z.string().min(1, 'Candidate ID is required'),
  dynamicFieldId: z.string().min(1, 'Field ID is required'),
  resolution: z.enum(['YES', 'NO']),
})

export type VoteInput = z.infer<typeof VoteSchema>

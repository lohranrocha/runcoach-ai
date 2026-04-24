import { z } from 'zod'

export const feedbackSchema = z.object({
  weekly_plan_id: z.string().uuid(),
  session_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida (use YYYY-MM-DD)'),
  completed: z.boolean(),
  perceived_effort: z.number().int().min(1).max(10).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
})

export type FeedbackInput = z.infer<typeof feedbackSchema>

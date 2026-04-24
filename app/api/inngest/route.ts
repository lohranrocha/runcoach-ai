import { serve } from 'inngest/next'
import { inngest } from '@/inngest/client'
import { generatePlanFunction } from '@/inngest/functions/generate-plan'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [generatePlanFunction],
})

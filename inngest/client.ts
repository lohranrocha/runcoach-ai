import { Inngest } from 'inngest'

export const inngest = new Inngest({
  id: 'runcoach-ai',
  // Em produção, INNGEST_EVENT_KEY e INNGEST_SIGNING_KEY são lidos automaticamente do env
})

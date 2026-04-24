import { routeAIRequest } from '@/lib/ai/router'
import type { AthleteContext } from '@/lib/ai/types'
import type { TrainingSession } from '@/lib/db/types'

export type ProcessFeedbackInput = {
  athleteContext: AthleteContext
  session: TrainingSession
  completed: boolean
  perceivedEffort: number | null
  notes: string | null
}

function buildUserMessage(input: ProcessFeedbackInput): string {
  const { session, completed, perceivedEffort, notes } = input

  const sessionInfo = [
    `Sessão planejada: ${session.title} (${session.type})`,
    session.distance_km ? `Distância: ${session.distance_km} km` : null,
    session.pace_target ? `Ritmo alvo: ${session.pace_target}` : null,
    `Descrição: ${session.description}`,
  ]
    .filter(Boolean)
    .join('\n')

  const feedbackInfo = [
    `Executou o treino: ${completed ? 'sim' : 'não'}`,
    perceivedEffort != null ? `Esforço percebido: ${perceivedEffort}/10` : null,
    notes ? `Observações do atleta: ${notes}` : null,
  ]
    .filter(Boolean)
    .join('\n')

  return (
    `O atleta acabou de registrar feedback sobre um treino.\n\n` +
    `${sessionInfo}\n\n` +
    `Feedback:\n${feedbackInfo}\n\n` +
    `Escreva um resumo de 2-3 frases para o atleta: reconheça o esforço, destaque algo positivo ou um ponto de atenção relevante com base nos dados acima. Seja direto e encorajador.`
  )
}

export async function processFeedback(input: ProcessFeedbackInput): Promise<string> {
  const result = await routeAIRequest({
    task: 'process_feedback',
    userMessage: buildUserMessage(input),
    athleteContext: input.athleteContext,
  })

  return result.content.trim()
}

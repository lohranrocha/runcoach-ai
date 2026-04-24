import { routeAIRequest } from '@/lib/ai/router'
import type { AthleteContext } from '@/lib/ai/types'
import type { TrainingSession } from '@/lib/db/types'

export type GeneratedWeeklyPlan = {
  george_explanation: string   // Explicação do George para o atleta
  title: string
  description: string
  focus: string
  total_km: number
  sessions: TrainingSession[]
}

export type GenerateWeeklyPlanInput = {
  athleteContext: AthleteContext
  weekNumber: number
  startDate: string           // YYYY-MM-DD
  previousWeeksSummary?: string
}

// Referência de pace e zonas por nível — impede a IA de dar paces absurdos.
// BPMs são aproximados para corredor recreativo típico (FCmáx ~185 bpm).
// Usar BPM em vez de % pois iniciantes não sabem calcular sua FCmáx.
const PACE_REFERENCE: Record<string, string> = {
  beginner: `
    Iniciante — use estes ranges como referência de pace e batimentos (valores aproximados):
    - Zona 1 — Recuperação        (abaixo de 115 bpm):  > 9:30/km
    - Zona 2 — Aeróbico base      (115–135 bpm):        8:00–9:30/km  ← CORRIDAS FÁCEIS e LONGÃO
    - Zona 3 — Aeróbico moderado  (135–152 bpm):        7:15–8:00/km
    - Zona 4 — Limiar anaeróbico  (152–168 bpm):        6:30–7:15/km  ← TEMPO runs
    - Zona 5 — Esforço máximo     (acima de 168 bpm):   5:45–6:30/km
    Nunca prescrevas tiros de alta intensidade para iniciantes sem adaptação prévia.`,

  intermediate: `
    Intermediário — use estes ranges como referência de pace e batimentos (valores aproximados):
    - Zona 1 — Recuperação        (abaixo de 115 bpm):  > 7:30/km
    - Zona 2 — Aeróbico base      (115–135 bpm):        6:30–7:30/km  ← CORRIDAS FÁCEIS e LONGÃO
    - Zona 3 — Aeróbico moderado  (135–152 bpm):        6:00–6:30/km
    - Zona 4 — Limiar anaeróbico  (152–168 bpm):        5:20–6:00/km  ← TEMPO runs
    - Zona 5 — Esforço máximo     (acima de 168 bpm):   4:45–5:20/km`,

  advanced: `
    Avançado — use estes ranges como referência de pace e batimentos (valores aproximados):
    - Zona 1 — Recuperação        (abaixo de 115 bpm):  > 6:15/km
    - Zona 2 — Aeróbico base      (115–135 bpm):        5:30–6:15/km  ← CORRIDAS FÁCEIS e LONGÃO
    - Zona 3 — Aeróbico moderado  (135–152 bpm):        5:00–5:30/km
    - Zona 4 — Limiar anaeróbico  (152–168 bpm):        4:20–5:00/km  ← TEMPO runs
    - Zona 5 — Esforço máximo     (acima de 168 bpm):   3:50–4:20/km`,

  elite: `
    Elite — use estes ranges como referência de pace e batimentos (valores aproximados):
    - Zona 1 — Recuperação        (abaixo de 115 bpm):  > 5:15/km
    - Zona 2 — Aeróbico base      (115–135 bpm):        4:45–5:15/km  ← CORRIDAS FÁCEIS e LONGÃO
    - Zona 3 — Aeróbico moderado  (135–152 bpm):        4:15–4:45/km
    - Zona 4 — Limiar anaeróbico  (152–168 bpm):        3:45–4:15/km  ← TEMPO runs
    - Zona 5 — Esforço máximo     (acima de 168 bpm):   3:10–3:45/km`,
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]!
}

function buildUserMessage(input: GenerateWeeklyPlanInput): string {
  const endDate = addDays(input.startDate, 6)
  const paceRef = PACE_REFERENCE[input.athleteContext.fitnessLevel] ?? ''

  const schema = JSON.stringify({
    george_explanation: 'string — explicação do George em 3-5 frases: por que este plano foi criado para este atleta, o foco da semana e o que o atleta deve esperar. Escreva na primeira pessoa do singular, como um coach falando diretamente ao atleta.',
    title: 'string — título curto (ex: Semana 1 — Base aeróbica)',
    description: 'string — resumo da semana em 1-2 frases',
    focus: 'string — foco principal (ex: rodagem base, velocidade, recuperação)',
    total_km: 'number — soma dos km de todas as sessões de corrida',
    sessions: [
      {
        day_of_week: 'number — 1=segunda, 2=terça, ..., 7=domingo',
        date: 'YYYY-MM-DD',
        type: 'easy_run | tempo | intervals | long_run | recovery | rest | cross_training',
        title: 'string — título curto da sessão',
        distance_km: 'number | null — null para descanso',
        duration_min: 'number | null',
        pace_target: 'string | null — use a tabela de pace fornecida. Ex: 8:00-9:00/km',
        training_zone: 'string | null — use o formato: "Zona 2 — Aeróbico base (115–135 bpm)". Inclua sempre o nome da zona, o nome descritivo e o range de BPM entre parênteses. null para descanso.',
        description: 'string — detalhes práticos do treino',
      },
    ],
  })

  let message =
    `Gere o plano de treino da semana ${input.weekNumber} para este atleta.\n` +
    `Período: ${input.startDate} (segunda) a ${endDate} (domingo)\n` +
    `\nTabela de pace de referência para este atleta:${paceRef}\n`

  if (input.previousWeeksSummary) {
    message += `\nResumo das semanas anteriores:\n${input.previousWeeksSummary}\n`
  }

  message +=
    `\nRetorne APENAS JSON válido no formato abaixo. ` +
    `Sem markdown, sem explicação, sem \`\`\`json\`\`\`. Apenas o JSON puro:\n\n${schema}`

  return message
}

function stripMarkdownFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
}

export async function generateWeeklyPlan(
  input: GenerateWeeklyPlanInput,
): Promise<{ plan: GeneratedWeeklyPlan; model: string }> {
  const result = await routeAIRequest({
    task: 'generate_weekly_plan',
    userMessage: buildUserMessage(input),
    athleteContext: input.athleteContext,
  })

  const jsonString = stripMarkdownFences(result.content)

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonString)
  } catch {
    throw new Error(
      `A IA retornou JSON inválido. Trecho: ${result.content.slice(0, 300)}`,
    )
  }

  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('title' in parsed) ||
    !('sessions' in parsed) ||
    !Array.isArray((parsed as Record<string, unknown>).sessions)
  ) {
    throw new Error('Estrutura do plano retornada pela IA é inválida')
  }

  return {
    plan: parsed as GeneratedWeeklyPlan,
    model: result.model,
  }
}

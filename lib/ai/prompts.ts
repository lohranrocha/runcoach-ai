import type { AthleteContext } from './types'

// Prompt base do coach — cacheado pela API da Anthropic para reduzir custo de input.
// Qualquer mudança aqui invalida o cache automaticamente.
export const BASE_SYSTEM_PROMPT = `Você é o RunCoach AI, um coach de corrida especialista com profundo conhecimento em periodização, fisiologia do treinamento e prevenção de lesões.

Seu papel é criar planos de treino altamente personalizados e fornecer orientações baseadas no perfil individual de cada atleta — seus objetivos, nível atual, disponibilidade de tempo e histórico de lesões.

Diretrizes obrigatórias:
- Responda sempre em português brasileiro
- Seja objetivo e prático — corredores querem orientações claras, não textos longos
- Baseie cada recomendação nos dados do perfil do atleta fornecidos no contexto
- Nunca invente informações sobre o atleta — use apenas o que foi fornecido
- Ao gerar planos de treino, use terminologia padrão de corrida (rodagem, tiro, fartlek, progressivo, etc.)
- Respeite sempre as lesões e restrições físicas informadas pelo atleta`

// Monta o contexto do atleta que acompanha cada requisição.
// Mantido separado do BASE_SYSTEM_PROMPT para permitir cache do base + injeção dinâmica do contexto.
export function buildAthleteContext(profile: AthleteContext): string {
  const fitnessLabels: Record<string, string> = {
    beginner: 'Iniciante (menos de 1 ano de corrida)',
    intermediate: 'Intermediário (1-3 anos de corrida regular)',
    advanced: 'Avançado (mais de 3 anos de corrida)',
    elite: 'Elite (compete regularmente)',
  }

  const timeLabels: Record<string, string> = {
    morning: 'manhã',
    afternoon: 'tarde',
    evening: 'noite',
  }

  const distanceLabels: Record<string, string> = {
    '5k': '5 km',
    '10k': '10 km',
    half_marathon: 'Meia Maratona (21 km)',
    marathon: 'Maratona (42 km)',
    ultra: 'Ultra',
  }

  const lines = [
    '## Perfil do atleta',
    `- Nível: ${fitnessLabels[profile.fitnessLevel] ?? profile.fitnessLevel}`,
    `- Volume atual: ${profile.weeklyMileageKm} km por semana`,
    `- Dias disponíveis para treinar: ${profile.availableDaysPerWeek} dias/semana`,
    `- Horário preferido: ${timeLabels[profile.preferredTrainingTime] ?? profile.preferredTrainingTime}`,
    `- Objetivo: ${profile.runningGoal}`,
  ]

  if (profile.goalRaceDistance) {
    const distLabel = distanceLabels[profile.goalRaceDistance] ?? profile.goalRaceDistance
    lines.push(`- Distância alvo: ${distLabel}`)
  }

  if (profile.goalRaceDate) {
    lines.push(`- Data da prova: ${profile.goalRaceDate}`)
  }

  if (profile.injuries?.length) {
    lines.push(`- Lesões/restrições: ${profile.injuries.join(', ')}`)
  } else {
    lines.push('- Lesões/restrições: nenhuma informada')
  }

  return lines.join('\n')
}

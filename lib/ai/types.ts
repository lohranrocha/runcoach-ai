// Tarefas que passam pelo AI Router
export type AITaskType =
  | 'generate_weekly_plan'      // Sonnet — geração complexa de plano
  | 'analyze_monthly_progress'  // Sonnet — análise de progresso mensal
  | 'process_feedback'          // Haiku  — processar feedback pós-treino
  | 'chat_response'             // Haiku  — resposta de chat simples

export type AIModel = 'claude-sonnet-4-6' | 'claude-haiku-4-5-20251001'

export type AthleteContext = {
  fitnessLevel: string
  weeklyMileageKm: number
  runningGoal: string
  availableDaysPerWeek: number
  preferredTrainingTime: string
  injuries?: string[] | null
  goalRaceDistance?: string | null
  goalRaceDate?: string | null
}

export type AIRouterInput = {
  task: AITaskType
  userMessage: string
  athleteContext?: AthleteContext
  // Contexto adicional por tarefa (ex: histórico resumido de feedback)
  extraContext?: string
}

export type AIRouterResult = {
  content: string
  model: AIModel
  inputTokens: number
  outputTokens: number
  cached: boolean
}

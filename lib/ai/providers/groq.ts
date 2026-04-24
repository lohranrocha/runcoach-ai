import Groq from 'groq-sdk'
import type { AIRouterInput, AIRouterResult, AITaskType } from '../types'
import { BASE_SYSTEM_PROMPT, buildAthleteContext } from '../prompts'

// Equivalência de modelos Groq → Anthropic
// llama-3.3-70b-versatile  ≈ Sonnet  (tarefas complexas)
// llama-3.1-8b-instant     ≈ Haiku   (tarefas simples)
type GroqModel = 'llama-3.3-70b-versatile' | 'llama-3.1-8b-instant'

const SONNET_TASKS: AITaskType[] = ['generate_weekly_plan', 'analyze_monthly_progress']

// Tarefas que devem retornar JSON puro — usa response_format do Groq para garantir validade
const JSON_TASKS: AITaskType[] = ['generate_weekly_plan', 'analyze_monthly_progress']

const MAX_TOKENS: Record<GroqModel, number> = {
  'llama-3.3-70b-versatile': 4096,
  'llama-3.1-8b-instant': 1024,
}

function selectModel(task: AITaskType): GroqModel {
  return SONNET_TASKS.includes(task) ? 'llama-3.3-70b-versatile' : 'llama-3.1-8b-instant'
}

let client: Groq | null = null

function getGroqClient(): Groq {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY não configurada. Adicione ao .env.local.')
  }
  if (!client) client = new Groq({ apiKey: process.env.GROQ_API_KEY })
  return client
}

export async function callGroq(input: AIRouterInput): Promise<AIRouterResult> {
  const groq = getGroqClient()
  const model = selectModel(input.task)

  const systemPrompt = [
    BASE_SYSTEM_PROMPT,
    input.athleteContext ? buildAthleteContext(input.athleteContext) : null,
    input.extraContext ?? null,
  ]
    .filter(Boolean)
    .join('\n\n')

  const response = await groq.chat.completions.create({
    model,
    max_tokens: MAX_TOKENS[model],
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: input.userMessage },
    ],
    ...(JSON_TASKS.includes(input.task) && {
      response_format: { type: 'json_object' },
    }),
  })

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('Resposta inesperada da API do Groq')

  return {
    content,
    // Retorna o nome do modelo Groq no campo model para rastreabilidade
    model: model as unknown as AIRouterResult['model'],
    inputTokens: response.usage?.prompt_tokens ?? 0,
    outputTokens: response.usage?.completion_tokens ?? 0,
    cached: false,
  }
}

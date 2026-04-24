import type { AIRouterInput, AIRouterResult, AIModel, AITaskType } from '../types'
import { getAnthropicClient } from '../client'
import { BASE_SYSTEM_PROMPT, buildAthleteContext } from '../prompts'

const SONNET_TASKS: AITaskType[] = ['generate_weekly_plan', 'analyze_monthly_progress']

const MAX_TOKENS: Record<AIModel, number> = {
  'claude-sonnet-4-6': 4096,
  'claude-haiku-4-5-20251001': 1024,
}

function selectModel(task: AITaskType): AIModel {
  return SONNET_TASKS.includes(task) ? 'claude-sonnet-4-6' : 'claude-haiku-4-5-20251001'
}

export async function callAnthropic(input: AIRouterInput): Promise<AIRouterResult> {
  const client = getAnthropicClient()
  const model = selectModel(input.task)

  const systemParts = [
    BASE_SYSTEM_PROMPT,
    input.athleteContext ? buildAthleteContext(input.athleteContext) : null,
    input.extraContext ?? null,
  ]
    .filter(Boolean)
    .join('\n\n')

  const response = await client.messages.create(
    {
      model,
      max_tokens: MAX_TOKENS[model],
      system: [{ type: 'text', text: systemParts, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: input.userMessage }],
    },
    { headers: { 'anthropic-beta': 'prompt-caching-2024-07-31' } },
  )

  const block = response.content[0]
  if (!block || block.type !== 'text') {
    throw new Error('Resposta inesperada da API da Anthropic')
  }

  const usage = response.usage as typeof response.usage & {
    cache_read_input_tokens?: number
  }

  const cached = (usage.cache_read_input_tokens ?? 0) > 0

  // Log estruturado para Axiom (coletado automaticamente via Vercel Log Drain)
  console.log(JSON.stringify({
    event: 'ai.call',
    provider: 'anthropic',
    model,
    task: input.task,
    input_tokens: usage.input_tokens,
    output_tokens: usage.output_tokens,
    cache_hit: cached,
  }))

  return {
    content: block.text,
    model,
    inputTokens: usage.input_tokens,
    outputTokens: usage.output_tokens,
    cached,
  }
}

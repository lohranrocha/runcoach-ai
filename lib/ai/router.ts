import type { AIRouterInput, AIRouterResult } from './types'
import { callAnthropic } from './providers/anthropic'
import { callGroq } from './providers/groq'

type AIProvider = 'anthropic' | 'groq'

function getProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER
  if (provider === 'groq') return 'groq'
  return 'anthropic'
}

export async function routeAIRequest(input: AIRouterInput): Promise<AIRouterResult> {
  const provider = getProvider()

  if (provider === 'groq') return callGroq(input)
  return callAnthropic(input)
}

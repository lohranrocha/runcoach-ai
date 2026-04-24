import Anthropic from '@anthropic-ai/sdk'

let client: Anthropic | null = null

// Singleton para reutilizar a conexão entre chamadas na mesma instância
export function getAnthropicClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY não configurada. Adicione ao .env.local.')
  }

  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  }

  return client
}

import { createClient } from '@/lib/db/supabase-server'
import { routeAIRequest } from '@/lib/ai/router'
import { NextResponse } from 'next/server'

// Endpoint de teste do AI Router — remover antes do deploy em produção
export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
  }

  try {
    const result = await routeAIRequest({
      task: 'chat_response',
      userMessage: 'Olá! Me dê uma dica rápida de aquecimento antes de correr.',
    })

    return NextResponse.json({
      ok: true,
      provider: process.env.AI_PROVIDER ?? 'anthropic',
      model: result.model,
      cached: result.cached,
      tokens: { input: result.inputTokens, output: result.outputTokens },
      response: result.content,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido'
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}

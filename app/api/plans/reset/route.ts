// ⚠️ REMOVER ANTES DE PRODUÇÃO — endpoint de reset para ambiente de desenvolvimento
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/supabase-server'

export async function DELETE() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Não disponível em produção' }, { status: 403 })
  }

  const supabase = createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (!user || authError) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  // Deleta na ordem correta respeitando foreign keys
  await supabase.from('session_feedback').delete().eq('user_id', user.id)
  await supabase.from('weekly_plans').delete().eq('user_id', user.id)
  await supabase.from('training_plans').delete().eq('user_id', user.id)

  return NextResponse.json({ ok: true })
}

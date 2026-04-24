import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/supabase-server'
import { getUserSubscription } from '@/lib/db/subscriptions'
import { PLAN_LIMITS } from '@/lib/stripe/config'
import { inngest } from '@/inngest/client'
export async function POST() {
  const supabase = createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (!user || authError) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { data: rawProfile, error: profileError } = await supabase
    .from('athlete_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profileError || !rawProfile) {
    return NextResponse.json(
      { error: 'Perfil de atleta não encontrado. Complete o onboarding primeiro.' },
      { status: 400 },
    )
  }

  // Verifica limite do plano Free (1 plano por mês)
  const { plan } = await getUserSubscription(user.id)
  const limits = PLAN_LIMITS[plan]

  if (limits.plansPerMonth !== Infinity) {
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)

    const { count } = await supabase
      .from('training_plans')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', startOfMonth.toISOString())

    if ((count ?? 0) >= limits.plansPerMonth) {
      return NextResponse.json(
        {
          error: 'Limite do plano Free atingido. Faça upgrade para Pro e gere planos ilimitados.',
          upgradeRequired: true,
        },
        { status: 403 },
      )
    }
  }

  // Dispara o job assíncrono — retorna imediatamente, a IA roda em background
  await inngest.send({
    name: 'plan/generate.requested',
    data: { userId: user.id },
  })

  return NextResponse.json({ queued: true })
}

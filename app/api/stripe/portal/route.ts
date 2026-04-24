import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/supabase-server'
import { getStripeClient } from '@/lib/stripe/client'
import { getUserSubscription } from '@/lib/db/subscriptions'

export async function POST() {
  const supabase = createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (!user || authError) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { stripeCustomerId } = await getUserSubscription(user.id)
  if (!stripeCustomerId) {
    return NextResponse.json({ error: 'Nenhuma assinatura ativa encontrada' }, { status: 400 })
  }

  try {
    const stripe = getStripeClient()
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

    const session = await stripe.billingPortal.sessions.create({
      customer: stripeCustomerId,
      return_url: `${appUrl}/dashboard`,
    })

    return NextResponse.json({ url: session.url })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao abrir portal de assinatura'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

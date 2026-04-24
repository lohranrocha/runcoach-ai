import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/db/supabase-server'
import { getStripeClient } from '@/lib/stripe/client'
import { getPriceId } from '@/lib/stripe/config'
import { getUserSubscription, setStripeCustomer } from '@/lib/db/subscriptions'
import type { SubscriptionPlan } from '@/lib/stripe/config'

const bodySchema = z.object({
  plan: z.enum(['pro', 'coach_plus']),
})

export async function POST(request: Request) {
  const supabase = createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (!user || authError) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const parsed = bodySchema.safeParse(await request.json())
  if (!parsed.success) {
    return NextResponse.json({ error: 'Plano inválido' }, { status: 400 })
  }

  const { plan } = parsed.data as { plan: Exclude<SubscriptionPlan, 'free'> }

  try {
    const stripe = getStripeClient()
    const { stripeCustomerId } = await getUserSubscription(user.id)

    const { data: profileData } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .single()

    const profile = profileData as { full_name: string | null } | null

    // Cria ou reutiliza o customer do Stripe
    let customerId = stripeCustomerId
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: profile?.full_name ?? undefined,
        metadata: { supabase_user_id: user.id },
      })
      customerId = customer.id
      await setStripeCustomer(user.id, customerId)
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: getPriceId(plan), quantity: 1 }],
      success_url: `${appUrl}/dashboard?checkout=success`,
      cancel_url: `${appUrl}/pricing?checkout=canceled`,
      locale: 'pt-BR',
    })

    return NextResponse.json({ url: session.url })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao criar sessão de pagamento'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

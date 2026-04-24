import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripeClient } from '@/lib/stripe/client'
import { getPlanFromPriceId } from '@/lib/stripe/config'
import { upsertSubscriptionByCustomer } from '@/lib/db/subscriptions'

// Desabilita o body parser do Next.js — precisamos do raw body para verificar a assinatura
export const runtime = 'nodejs'

export async function POST(request: Request) {
  const rawBody = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Assinatura ausente' }, { status: 400 })
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!webhookSecret) {
    return NextResponse.json({ error: 'STRIPE_WEBHOOK_SECRET não configurada' }, { status: 500 })
  }

  let event: Stripe.Event
  try {
    const stripe = getStripeClient()
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
  } catch {
    return NextResponse.json({ error: 'Assinatura inválida' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        if (session.mode !== 'subscription') break

        const stripe = getStripeClient()
        const subscription = await stripe.subscriptions.retrieve(
          session.subscription as string,
        )

        const priceId = subscription.items.data[0]?.price.id ?? ''
        const plan = getPlanFromPriceId(priceId) ?? 'free'

        await upsertSubscriptionByCustomer(session.customer as string, {
          stripe_subscription_id: subscription.id,
          subscription_status: subscription.status as 'active',
          subscription_plan: plan,
          // trial_end como fallback de data de expiração — current_period_end foi removido na API dahlia
          subscription_period_end: subscription.trial_end
            ? new Date(subscription.trial_end * 1000).toISOString()
            : null,
        })
        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const priceId = subscription.items.data[0]?.price.id ?? ''
        const plan = getPlanFromPriceId(priceId) ?? 'free'

        await upsertSubscriptionByCustomer(subscription.customer as string, {
          stripe_subscription_id: subscription.id,
          subscription_status: subscription.status as 'active' | 'past_due' | 'trialing',
          subscription_plan: plan,
          subscription_period_end: subscription.trial_end
            ? new Date(subscription.trial_end * 1000).toISOString()
            : null,
        })
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription

        await upsertSubscriptionByCustomer(subscription.customer as string, {
          stripe_subscription_id: null,
          subscription_status: 'canceled',
          subscription_plan: 'free',
          subscription_period_end: null,
        })
        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro interno no webhook'
    console.error('[stripe-webhook]', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

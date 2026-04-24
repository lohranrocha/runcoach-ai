import { createServiceClient } from '@/lib/db/supabase-server'
import { createClient } from '@/lib/db/supabase-server'
import type { SubscriptionPlan, SubscriptionStatus } from '@/lib/stripe/config'

type SubscriptionData = {
  stripe_customer_id?: string | null
  stripe_subscription_id?: string | null
  subscription_status: SubscriptionStatus
  subscription_plan: SubscriptionPlan
  subscription_period_end?: string | null
}

// Usado nos webhooks do Stripe — precisa do service role para ignorar RLS
export async function upsertSubscriptionByCustomer(
  stripeCustomerId: string,
  data: SubscriptionData,
): Promise<{ error: string | null }> {
  const supabase = createServiceClient()

  const { error } = await supabase
    .from('profiles')
    .update(data)
    .eq('stripe_customer_id', stripeCustomerId)

  return { error: error?.message ?? null }
}

// Associa um customer ID do Stripe a um usuário (na primeira compra)
export async function setStripeCustomer(
  userId: string,
  stripeCustomerId: string,
): Promise<{ error: string | null }> {
  const supabase = createServiceClient()

  const { error } = await supabase
    .from('profiles')
    .update({ stripe_customer_id: stripeCustomerId })
    .eq('id', userId)

  return { error: error?.message ?? null }
}

// Retorna o plano atual do usuário autenticado
export async function getUserSubscription(userId: string): Promise<{
  plan: SubscriptionPlan
  status: SubscriptionStatus
  stripeCustomerId: string | null
}> {
  const supabase = createClient()

  const { data } = await supabase
    .from('profiles')
    .select('subscription_plan, subscription_status, stripe_customer_id')
    .eq('id', userId)
    .single()

  const row = data as {
    subscription_plan: SubscriptionPlan
    subscription_status: SubscriptionStatus
    stripe_customer_id: string | null
  } | null

  return {
    plan: row?.subscription_plan ?? 'free',
    status: row?.subscription_status ?? 'free',
    stripeCustomerId: row?.stripe_customer_id ?? null,
  }
}

export type SubscriptionPlan = 'free' | 'pro' | 'coach_plus'
export type SubscriptionStatus = 'free' | 'active' | 'trialing' | 'past_due' | 'canceled'

export const PLAN_NAMES: Record<SubscriptionPlan, string> = {
  free: 'Free',
  pro: 'Pro',
  coach_plus: 'Coach+',
}

export const PLAN_PRICES: Record<Exclude<SubscriptionPlan, 'free'>, { label: string; amountCents: number }> = {
  pro:        { label: 'R$ 39/mês', amountCents: 3900 },
  coach_plus: { label: 'R$ 89/mês', amountCents: 8900 },
}

export const PLAN_LIMITS: Record<SubscriptionPlan, {
  plansPerMonth: number       // Infinity = ilimitado
  chatMessagesPerDay: number  // 0 = sem chat
  advancedAnalysis: boolean
}> = {
  free:        { plansPerMonth: 1,        chatMessagesPerDay: 0,        advancedAnalysis: false },
  pro:         { plansPerMonth: Infinity, chatMessagesPerDay: 10,       advancedAnalysis: false },
  coach_plus:  { plansPerMonth: Infinity, chatMessagesPerDay: Infinity, advancedAnalysis: true  },
}

export const PLAN_FEATURES: Record<SubscriptionPlan, string[]> = {
  free: [
    '1 plano de treino por mês',
    'Plano semanal personalizado',
    'Registro de feedback pós-treino',
  ],
  pro: [
    'Planos ilimitados',
    'Chat com George (10 msgs/dia)',
    'Registro de feedback pós-treino',
    'Análise de progresso semanal',
  ],
  coach_plus: [
    'Tudo do Pro',
    'Chat ilimitado com George',
    'Análise avançada de desempenho',
    'Suporte prioritário',
  ],
}

// Mapeia price ID do Stripe para o plano interno.
// Os IDs vêm de variáveis de ambiente configuradas no Stripe Dashboard.
export function getPlanFromPriceId(priceId: string): SubscriptionPlan | null {
  if (priceId === process.env.STRIPE_PRICE_PRO_MONTHLY) return 'pro'
  if (priceId === process.env.STRIPE_PRICE_COACH_PLUS_MONTHLY) return 'coach_plus'
  return null
}

export function getPriceId(plan: Exclude<SubscriptionPlan, 'free'>): string {
  const key = plan === 'pro' ? 'STRIPE_PRICE_PRO_MONTHLY' : 'STRIPE_PRICE_COACH_PLUS_MONTHLY'
  const id = process.env[key]
  if (!id) throw new Error(`${key} não configurada`)
  return id
}

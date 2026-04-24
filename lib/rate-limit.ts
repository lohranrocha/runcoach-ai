import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import type { SubscriptionPlan } from '@/lib/stripe/config'

// Lazy init — só inicializa se as envs estiverem configuradas
let ratelimit: Ratelimit | null = null

function getRatelimit(): Ratelimit | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null
  }
  if (!ratelimit) {
    ratelimit = new Ratelimit({
      redis: new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      }),
      // Janela deslizante: Free = 2/hora, Pro = 20/hora, Coach+ = 60/hora
      limiter: Ratelimit.slidingWindow(60, '1 h'),
      prefix: 'runcoach:ratelimit',
    })
  }
  return ratelimit
}

// Limite de chamadas de IA por hora por plano
const HOURLY_AI_LIMITS: Record<SubscriptionPlan, number> = {
  free:        2,
  pro:         20,
  coach_plus:  60,
}

export async function checkAIRateLimit(
  userId: string,
  plan: SubscriptionPlan,
): Promise<{ allowed: boolean; remaining: number; reset: Date }> {
  const rl = getRatelimit()

  // Sem Redis configurado: permite tudo (dev local)
  if (!rl) {
    return { allowed: true, remaining: 99, reset: new Date() }
  }

  const limit = HOURLY_AI_LIMITS[plan]
  const key = `ai:${userId}:${plan}`

  // Cria instância com o limite correto para este plano
  const planRatelimit = new Ratelimit({
    redis: new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    }),
    limiter: Ratelimit.slidingWindow(limit, '1 h'),
    prefix: 'runcoach:ratelimit',
  })

  const { success, remaining, reset } = await planRatelimit.limit(key)

  return { allowed: success, remaining, reset: new Date(reset) }
}

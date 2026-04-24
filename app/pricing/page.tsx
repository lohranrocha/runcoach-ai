'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { PLAN_FEATURES, PLAN_NAMES, PLAN_PRICES } from '@/lib/stripe/config'
import type { SubscriptionPlan } from '@/lib/stripe/config'

export default function PricingPage() {
  const router = useRouter()
  const [loadingPlan, setLoadingPlan] = useState<SubscriptionPlan | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubscribe(plan: Exclude<SubscriptionPlan, 'free'>) {
    setLoadingPlan(plan)
    setError(null)

    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const data = await res.json() as { url?: string; error?: string }

      if (!res.ok || !data.url) {
        if (res.status === 401) {
          router.push('/cadastro')
          return
        }
        setError(data.error ?? 'Erro ao iniciar checkout')
        return
      }

      window.location.href = data.url
    } catch {
      setError('Falha na conexão. Tente novamente.')
    } finally {
      setLoadingPlan(null)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h1 className="text-4xl font-bold tracking-tight mb-3">
            Escolha seu plano
          </h1>
          <p className="text-muted-foreground text-lg">
            Planos de treino personalizados com IA para todos os níveis
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {/* Free */}
          <Card className="relative">
            <CardHeader className="pb-4">
              <p className="text-sm font-medium text-muted-foreground">{PLAN_NAMES.free}</p>
              <CardTitle className="text-3xl font-bold">R$ 0</CardTitle>
              <p className="text-sm text-muted-foreground">Para sempre grátis</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <ul className="space-y-2">
                {PLAN_FEATURES.free.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="w-full" onClick={() => router.push('/cadastro')}>
                Começar grátis
              </Button>
            </CardContent>
          </Card>

          {/* Pro */}
          <Card className="relative border-primary shadow-lg">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <Badge>Mais popular</Badge>
            </div>
            <CardHeader className="pb-4">
              <p className="text-sm font-medium text-muted-foreground">{PLAN_NAMES.pro}</p>
              <CardTitle className="text-3xl font-bold">{PLAN_PRICES.pro.label}</CardTitle>
              <p className="text-sm text-muted-foreground">Cancele quando quiser</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <ul className="space-y-2">
                {PLAN_FEATURES.pro.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                className="w-full"
                onClick={() => handleSubscribe('pro')}
                disabled={loadingPlan !== null}
              >
                {loadingPlan === 'pro' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assinar Pro
              </Button>
            </CardContent>
          </Card>

          {/* Coach+ */}
          <Card className="relative">
            <CardHeader className="pb-4">
              <p className="text-sm font-medium text-muted-foreground">{PLAN_NAMES.coach_plus}</p>
              <CardTitle className="text-3xl font-bold">{PLAN_PRICES.coach_plus.label}</CardTitle>
              <p className="text-sm text-muted-foreground">Cancele quando quiser</p>
            </CardHeader>
            <CardContent className="space-y-5">
              <ul className="space-y-2">
                {PLAN_FEATURES.coach_plus.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => handleSubscribe('coach_plus')}
                disabled={loadingPlan !== null}
              >
                {loadingPlan === 'coach_plus' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Assinar Coach+
              </Button>
            </CardContent>
          </Card>
        </div>

        {error && (
          <p className="text-center text-sm text-destructive mt-6">{error}</p>
        )}
      </div>
    </main>
  )
}

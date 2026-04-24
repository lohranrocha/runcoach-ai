'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Loader2, Zap, Settings } from 'lucide-react'
import { PLAN_NAMES } from '@/lib/stripe/config'
import type { SubscriptionPlan } from '@/lib/stripe/config'

type Props = {
  plan: SubscriptionPlan
  hasStripeCustomer: boolean
}

export function SubscriptionBanner({ plan, hasStripeCustomer }: Props) {
  const router = useRouter()
  const [loadingPortal, setLoadingPortal] = useState(false)

  async function handlePortal() {
    setLoadingPortal(true)
    try {
      const res = await fetch('/api/stripe/portal', { method: 'POST' })
      const data = await res.json() as { url?: string }
      if (data.url) window.location.href = data.url
    } finally {
      setLoadingPortal(false)
    }
  }

  if (plan === 'free') {
    return (
      <div className="flex items-center justify-between rounded-lg border border-dashed px-4 py-3 text-sm">
        <span className="text-muted-foreground">
          Plano <strong>Free</strong> · 1 plano/mês
        </span>
        <Button size="sm" onClick={() => router.push('/pricing')}>
          <Zap className="mr-1.5 h-3.5 w-3.5" />
          Fazer upgrade
        </Button>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between rounded-lg border px-4 py-3 text-sm">
      <div className="flex items-center gap-2">
        <Badge variant="secondary">{PLAN_NAMES[plan]}</Badge>
        <span className="text-muted-foreground">Assinatura ativa</span>
      </div>
      {hasStripeCustomer && (
        <Button variant="ghost" size="sm" onClick={handlePortal} disabled={loadingPortal}>
          {loadingPortal
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <Settings className="h-3.5 w-3.5" />
          }
          <span className="ml-1.5">Gerenciar</span>
        </Button>
      )}
    </div>
  )
}

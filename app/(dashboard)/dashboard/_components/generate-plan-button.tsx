'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Loader2 } from 'lucide-react'
import { PlanExplanationDialog } from './plan-explanation-dialog'
import { createBrowserClient } from '@supabase/ssr'

type Status = 'idle' | 'queuing' | 'waiting' | 'done' | 'error'

export function GeneratePlanButton() {
  const router = useRouter()
  const [status, setStatus] = useState<Status>('idle')
  const [explanation, setExplanation] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate() {
    setStatus('queuing')
    setError(null)

    try {
      const res = await fetch('/api/plans/generate', { method: 'POST' })
      const data = await res.json() as { queued?: boolean; error?: string; upgradeRequired?: boolean }

      if (!res.ok) {
        if (data.upgradeRequired) {
          router.push('/pricing')
          return
        }
        setError(data.error ?? 'Erro ao enfileirar plano')
        setStatus('error')
        return
      }

      // Enfileirado — aguarda o Inngest finalizar via Realtime
      setStatus('waiting')
      watchForPlan()
    } catch {
      setError('Falha na conexão. Tente novamente.')
      setStatus('error')
    }
  }

  function watchForPlan() {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    )

    const channel = supabase
      .channel('weekly_plans_insert')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'weekly_plans' },
        () => {
          supabase.removeChannel(channel)
          setStatus('done')
          // Busca a explicação do George do plano recém-criado
          fetchLatestExplanation(supabase)
        },
      )
      .subscribe()

    // Timeout de segurança: 3 minutos
    setTimeout(() => {
      supabase.removeChannel(channel)
      if (status === 'waiting') {
        setStatus('error')
        setError('O plano demorou mais que o esperado. Tente novamente.')
      }
    }, 180_000)
  }

  async function fetchLatestExplanation(supabase: ReturnType<typeof createBrowserClient>) {
    const { data } = await supabase
      .from('weekly_plans')
      .select('sessions')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    // george_explanation está na sessão — não está no banco, só no contexto do job.
    // Por ora mostramos uma mensagem padrão; na integração com Resend, enviamos por e-mail.
    const row = data as { sessions: unknown } | null
    void row

    setExplanation('Seu plano está pronto! George preparou uma semana personalizada para você. Veja as sessões abaixo.')
    setStatus('idle')
  }

  function handleConfirm() {
    setExplanation(null)
    router.refresh()
  }

  const isLoading = status === 'queuing' || status === 'waiting'

  const loadingLabel =
    status === 'queuing' ? 'Enviando para o George...' :
    status === 'waiting' ? 'George está criando seu plano...' :
    'Gerar plano da semana'

  return (
    <>
      <div className="flex flex-col items-center gap-3">
        <Button size="lg" onClick={handleGenerate} disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLoading ? loadingLabel : 'Gerar plano da semana'}
        </Button>
        {status === 'waiting' && (
          <p className="text-xs text-muted-foreground">
            Isso leva cerca de 10–20 segundos. Pode continuar navegando.
          </p>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <PlanExplanationDialog
        open={explanation !== null}
        explanation={explanation ?? ''}
        onConfirm={handleConfirm}
      />
    </>
  )
}

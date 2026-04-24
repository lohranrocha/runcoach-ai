'use client'

// ⚠️ REMOVER ANTES DE PRODUÇÃO
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export function DevResetButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleReset() {
    if (!confirm('Apagar todos os planos e feedbacks desta conta?')) return
    setLoading(true)
    await fetch('/api/plans/reset', { method: 'DELETE' })
    router.refresh()
    setLoading(false)
  }

  return (
    <button
      onClick={handleReset}
      disabled={loading}
      className="text-xs text-muted-foreground underline underline-offset-2 hover:text-destructive transition-colors"
    >
      {loading ? 'Resetando...' : '[dev] resetar planos'}
    </button>
  )
}

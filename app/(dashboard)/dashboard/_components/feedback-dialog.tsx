'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Loader2 } from 'lucide-react'
import type { TrainingSession } from '@/lib/db/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  session: TrainingSession
  weeklyPlanId: string
}

const EFFORT_LABELS: Record<number, string> = {
  1: 'Muito leve',
  2: 'Leve',
  3: 'Moderado',
  4: 'Um pouco difícil',
  5: 'Difícil',
  6: 'Bem difícil',
  7: 'Muito difícil',
  8: 'Extenuante',
  9: 'Máximo',
  10: 'Além do limite',
}

export function FeedbackDialog({ open, onOpenChange, session, weeklyPlanId }: Props) {
  const router = useRouter()
  const [completed, setCompleted] = useState<boolean | null>(null)
  const [effort, setEffort] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function resetForm() {
    setCompleted(null)
    setEffort(null)
    setNotes('')
    setError(null)
  }

  async function handleSubmit() {
    if (completed === null) {
      setError('Informe se você completou o treino.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekly_plan_id: weeklyPlanId,
          session_date: session.date,
          completed,
          perceived_effort: effort,
          notes: notes.trim() || null,
        }),
      })

      const data = await res.json() as { error?: string }

      if (!res.ok) {
        setError(data.error ?? 'Erro ao salvar feedback.')
        return
      }

      onOpenChange(false)
      resetForm()
      router.refresh()
    } catch {
      setError('Falha na conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) resetForm() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{session.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          {/* Completou? */}
          <div className="space-y-2">
            <Label>Você completou o treino?</Label>
            <div className="flex gap-2">
              <Button
                variant={completed === true ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCompleted(true)}
              >
                Sim
              </Button>
              <Button
                variant={completed === false ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCompleted(false)}
              >
                Não
              </Button>
            </div>
          </div>

          {/* Esforço percebido */}
          <div className="space-y-2">
            <Label>
              Esforço percebido{' '}
              {effort !== null && (
                <span className="text-muted-foreground font-normal">
                  — {effort}/10 · {EFFORT_LABELS[effort]}
                </span>
              )}
            </Label>
            <div className="flex gap-1 flex-wrap">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  onClick={() => setEffort(n === effort ? null : n)}
                  className={`w-8 h-8 rounded text-sm font-medium transition-colors ${
                    effort === n
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80 text-foreground'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Notas */}
          <div className="space-y-2">
            <Label htmlFor="notes">Observações (opcional)</Label>
            <Textarea
              id="notes"
              placeholder="Como foi o treino? Alguma dor, dificuldade ou destaque?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={1000}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button className="w-full" onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? 'Salvando...' : 'Salvar feedback'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

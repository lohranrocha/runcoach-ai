'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'

type Props = {
  open: boolean
  explanation: string
  onConfirm: () => void
}

export function PlanExplanationDialog({ open, explanation, onConfirm }: Props) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onConfirm() }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-xl select-none">
              🏃
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                George · Seu coach de corrida
              </p>
              <DialogTitle className="text-base">Sobre o seu plano desta semana</DialogTitle>
            </div>
          </div>
        </DialogHeader>

        <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
          {explanation}
        </p>

        <Button className="w-full mt-2" onClick={onConfirm}>
          Ver meu plano
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </DialogContent>
    </Dialog>
  )
}

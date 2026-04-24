'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle2, Clock, MapPin, Zap } from 'lucide-react'
import { FeedbackDialog } from './feedback-dialog'
import type { TrainingSession, SessionFeedback } from '@/lib/db/types'

type Props = {
  session: TrainingSession
  weeklyPlanId: string
  feedback: SessionFeedback | null
}

const SESSION_TYPE_CONFIG: Record<
  string,
  { label: string; className: string }
> = {
  easy_run:      { label: 'Corrida leve',     className: 'bg-green-100 text-green-800 hover:bg-green-100' },
  tempo:         { label: 'Tempo/Progressivo', className: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100' },
  intervals:     { label: 'Tiro',             className: 'bg-red-100 text-red-800 hover:bg-red-100' },
  long_run:      { label: 'Longão',           className: 'bg-blue-100 text-blue-800 hover:bg-blue-100' },
  recovery:      { label: 'Recuperação',      className: 'bg-teal-100 text-teal-800 hover:bg-teal-100' },
  rest:          { label: 'Descanso',         className: 'bg-gray-100 text-gray-500 hover:bg-gray-100' },
  cross_training:{ label: 'Treino cruzado',   className: 'bg-purple-100 text-purple-800 hover:bg-purple-100' },
}

const DAY_LABELS = ['', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export function SessionCard({ session, weeklyPlanId, feedback }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false)

  const typeConfig = SESSION_TYPE_CONFIG[session.type] ?? {
    label: session.type,
    className: 'bg-gray-100 text-gray-700',
  }

  const isRest = session.type === 'rest'
  const dayLabel = DAY_LABELS[session.day_of_week] ?? ''

  return (
    <>
      <Card className={`transition-opacity ${isRest ? 'opacity-60' : ''}`}>
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground mb-1">
                {dayLabel} · {session.date}
              </p>
              <CardTitle className="text-base">{session.title}</CardTitle>
            </div>
            <Badge className={typeConfig.className}>{typeConfig.label}</Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {!isRest && (
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
              {session.distance_km != null && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {session.distance_km} km
                </span>
              )}
              {session.duration_min != null && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {session.duration_min} min
                </span>
              )}
              {session.pace_target && (
                <span className="flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5" />
                  {session.pace_target}
                </span>
              )}
              {session.training_zone && (
                <span className="flex items-center gap-1 text-xs font-medium text-primary/80">
                  {session.training_zone}
                </span>
              )}
            </div>
          )}

          <p className="text-sm text-muted-foreground leading-relaxed">
            {session.description}
          </p>

          {!isRest && (
            <div className="pt-1">
              {feedback ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-sm text-green-700">
                    <CheckCircle2 className="h-4 w-4" />
                    {feedback.completed ? 'Treino concluído' : 'Treino não realizado'}
                    {feedback.perceived_effort != null && (
                      <span className="text-muted-foreground ml-1">
                        · Esforço {feedback.perceived_effort}/10
                      </span>
                    )}
                  </div>
                  {feedback.ai_summary && (
                    <p className="text-xs text-muted-foreground italic pl-5">
                      {feedback.ai_summary}
                    </p>
                  )}
                </div>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDialogOpen(true)}
                >
                  Registrar treino
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {!isRest && (
        <FeedbackDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          session={session}
          weeklyPlanId={weeklyPlanId}
        />
      )}
    </>
  )
}

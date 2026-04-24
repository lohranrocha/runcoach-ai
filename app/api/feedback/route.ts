import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/supabase-server'
import { feedbackSchema } from '@/lib/validations/feedback'
import { processFeedback } from '@/lib/ai/tasks/process-feedback'
import { createSessionFeedback } from '@/lib/db/session-feedback'
import type { AthleteProfile, WeeklyPlan, TrainingSession } from '@/lib/db/types'

export async function POST(request: Request) {
  const supabase = createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (!user || authError) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const body: unknown = await request.json()
  const parsed = feedbackSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Dados inválidos', issues: parsed.error.issues },
      { status: 400 },
    )
  }

  const { weekly_plan_id, session_date, completed, perceived_effort, notes } = parsed.data

  // Verifica que o plano pertence ao usuário
  const { data: weeklyPlanRaw, error: planError } = await supabase
    .from('weekly_plans')
    .select('*')
    .eq('id', weekly_plan_id)
    .eq('user_id', user.id)
    .single()

  if (planError || !weeklyPlanRaw) {
    return NextResponse.json({ error: 'Plano semanal não encontrado' }, { status: 404 })
  }

  const weeklyPlan = weeklyPlanRaw as WeeklyPlan
  const sessions = weeklyPlan.sessions as TrainingSession[]

  const session = sessions.find((s) => s.date === session_date)
  if (!session) {
    return NextResponse.json(
      { error: `Sessão não encontrada para a data ${session_date}` },
      { status: 404 },
    )
  }

  // Busca perfil do atleta para contexto da IA
  const { data: profileRaw } = await supabase
    .from('athlete_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = profileRaw as AthleteProfile | null

  let aiSummary: string | null = null

  // Gera resumo com Haiku apenas se o usuário preencheu algo além do "completou?"
  if (profile && (perceived_effort != null || notes)) {
    try {
      aiSummary = await processFeedback({
        athleteContext: {
          fitnessLevel: profile.fitness_level,
          weeklyMileageKm: profile.weekly_mileage_km,
          runningGoal: profile.running_goal,
          availableDaysPerWeek: profile.available_days_per_week,
          preferredTrainingTime: profile.preferred_training_time,
          injuries: profile.injuries,
          goalRaceDistance: profile.goal_race_distance,
          goalRaceDate: profile.goal_race_date,
        },
        session,
        completed,
        perceivedEffort: perceived_effort ?? null,
        notes: notes ?? null,
      })
    } catch {
      // Falha na IA não bloqueia o salvamento do feedback
      aiSummary = null
    }
  }

  const { data: feedback, error: feedbackError } = await createSessionFeedback({
    weekly_plan_id,
    user_id: user.id,
    session_date,
    completed,
    perceived_effort: perceived_effort ?? null,
    notes: notes ?? null,
    ai_summary: aiSummary,
  })

  if (feedbackError || !feedback) {
    return NextResponse.json({ error: 'Erro ao salvar feedback' }, { status: 500 })
  }

  return NextResponse.json({ feedback })
}

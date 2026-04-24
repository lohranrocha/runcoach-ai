import { inngest } from '@/inngest/client'
import { createServiceClient } from '@/lib/db/supabase-server'
import { generateWeeklyPlan } from '@/lib/ai/tasks/generate-weekly-plan'
import { createTrainingPlan, getActivePlan, updateTrainingPlanModel } from '@/lib/db/training-plans'
import { createWeeklyPlan, getLatestWeek } from '@/lib/db/weekly-plans'
import { sendPlanReadyEmail } from '@/lib/resend/emails'
import type { AthleteProfile } from '@/lib/db/types'

export type GeneratePlanEventData = {
  userId: string
}

function todayISO(): string {
  return new Date().toISOString().split('T')[0]!
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]!
}

export const generatePlanFunction = inngest.createFunction(
  {
    id: 'generate-weekly-plan',
    name: 'Gerar plano semanal',
    retries: 2,
    triggers: [{ event: 'plan/generate.requested' }],
  },
  async ({ event, step }) => {
    const { userId } = event.data as GeneratePlanEventData

    // Usa service client — função roda fora do contexto de request do usuário
    const supabase = createServiceClient()

    const profile = await step.run('fetch-athlete-profile', async () => {
      const { data, error } = await supabase
        .from('athlete_profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error || !data) throw new Error('Perfil de atleta não encontrado')
      return data as AthleteProfile
    })

    const { trainingPlanId, weekNumber, weekStartDate } = await step.run(
      'resolve-plan-context',
      async () => {
        const { data: activePlan } = await getActivePlan(userId)

        if (activePlan) {
          const { data: latestWeek } = await getLatestWeek(activePlan.id)
          return {
            trainingPlanId: activePlan.id,
            weekNumber: (latestWeek?.week_number ?? 0) + 1,
            weekStartDate: latestWeek ? addDays(latestWeek.start_date, 7) : todayISO(),
          }
        }

        const startDate = todayISO()
        const { data: newPlan, error } = await createTrainingPlan({
          user_id: userId,
          title: `Plano de Treino — ${profile.goal_race_distance ?? 'Corrida'}`,
          description: profile.running_goal,
          goal_race_distance: profile.goal_race_distance,
          goal_race_date: profile.goal_race_date,
          start_date: startDate,
          end_date: addDays(startDate, 83),
          status: 'active',
          ai_model_used: null,
        })

        if (error || !newPlan) throw new Error('Erro ao criar plano de treino')

        return { trainingPlanId: newPlan.id, weekNumber: 1, weekStartDate: startDate }
      },
    )

    const { generated, model } = await step.run('call-ai', async () => {
      const result = await generateWeeklyPlan({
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
        weekNumber,
        startDate: weekStartDate,
      })
      return { generated: result.plan, model: result.model }
    })

    const weeklyPlan = await step.run('save-weekly-plan', async () => {
      const { data, error } = await createWeeklyPlan({
        training_plan_id: trainingPlanId,
        user_id: userId,
        week_number: weekNumber,
        start_date: weekStartDate,
        focus: generated.focus,
        total_km: generated.total_km,
        sessions: generated.sessions,
        status: 'active',
      })
      if (error || !data) throw new Error('Erro ao salvar plano semanal')
      return data
    })

    if (weekNumber === 1) {
      await step.run('update-model', () => updateTrainingPlanModel(trainingPlanId, model))
    }

    // Notifica o atleta por e-mail que o plano está pronto
    await step.run('notify-email', async () => {
      const { data: authUser } = await supabase.auth.admin.getUserById(userId)
      const email = authUser.user?.email
      if (!email) return

      const { data: profileData } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userId)
        .single()
      const firstName = (profileData as { full_name: string | null } | null)?.full_name?.split(' ')[0] ?? 'atleta'

      // Falha silenciosa — não bloqueia o job
      await sendPlanReadyEmail(email, firstName).catch(() => null)
    })

    return {
      trainingPlanId,
      weeklyPlanId: weeklyPlan.id,
      georgeExplanation: generated.george_explanation ?? null,
    }
  },
)

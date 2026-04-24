import { redirect } from 'next/navigation'
import { createClient } from '@/lib/db/supabase-server'
import { getAthleteProfile } from '@/lib/db/athlete-profiles'
import { getActivePlan } from '@/lib/db/training-plans'
import { getActiveWeeklyPlan } from '@/lib/db/weekly-plans'
import { getFeedbackForWeek } from '@/lib/db/session-feedback'
import { GeneratePlanButton } from './_components/generate-plan-button'
import { SessionCard } from './_components/session-card'
import { DevResetButton } from './_components/dev-reset-button'
import { SubscriptionBanner } from './_components/subscription-banner'
import { getUserSubscription } from '@/lib/db/subscriptions'
import type { TrainingSession, SessionFeedback } from '@/lib/db/types'
import type { SubscriptionPlan } from '@/lib/stripe/config'
import { CalendarDays, TrendingUp, Dumbbell } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: athleteProfile } = await getAthleteProfile(user.id)
  if (!athleteProfile?.onboarding_completed_at) redirect('/onboarding')

  const { plan, stripeCustomerId } = await getUserSubscription(user.id)

  const { data: profileData } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  const row = profileData as { full_name: string | null } | null
  const firstName = row?.full_name?.split(' ')[0] ?? 'atleta'

  const { data: activePlan } = await getActivePlan(user.id)

  // Sem plano ativo — estado vazio
  if (!activePlan) {
    return (
      <main className="min-h-screen p-8 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Olá, {firstName}!</h1>
        <p className="text-muted-foreground mb-4">
          Tudo pronto para começar. Gere seu primeiro plano de treino personalizado.
        </p>
        <SubscriptionBanner plan={plan as SubscriptionPlan} hasStripeCustomer={!!stripeCustomerId} />
        <div className="mb-6" />

        <div className="rounded-2xl border bg-card p-10 text-center space-y-4">
          <div className="text-4xl">🏃</div>
          <h2 className="text-xl font-semibold">Seu plano está esperando</h2>
          <p className="text-muted-foreground text-sm max-w-sm mx-auto">
            A IA vai analisar seu perfil e gerar uma semana de treino personalizada
            com sessões detalhadas de acordo com seu nível e objetivo.
          </p>
          <div className="pt-2">
            <GeneratePlanButton />
          </div>
        </div>
      </main>
    )
  }

  const { data: activeWeek } = await getActiveWeeklyPlan(activePlan.id)

  // Plano existe mas sem semana ativa ainda
  if (!activeWeek) {
    return (
      <main className="min-h-screen p-8 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Olá, {firstName}!</h1>
        <p className="text-muted-foreground mb-10">
          Plano <span className="font-medium text-foreground">{activePlan.title}</span> ativo.
        </p>
        <div className="rounded-2xl border bg-card p-10 text-center space-y-4">
          <h2 className="text-xl font-semibold">Gere a próxima semana</h2>
          <p className="text-muted-foreground text-sm">
            Você completou todas as semanas planejadas. Gere a próxima!
          </p>
          <div className="pt-2">
            <GeneratePlanButton />
          </div>
        </div>
      </main>
    )
  }

  const { data: weekFeedback } = await getFeedbackForWeek(activeWeek.id)
  const feedbackByDate = weekFeedback.reduce<Record<string, SessionFeedback>>(
    (acc, fb) => ({ ...acc, [fb.session_date]: fb }),
    {},
  )

  const sessions = activeWeek.sessions as TrainingSession[]
  const trainingSessions = sessions.filter((s) => s.type !== 'rest')
  const completedCount = trainingSessions.filter(
    (s) => feedbackByDate[s.date]?.completed,
  ).length

  return (
    <main className="min-h-screen p-8 max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">Olá, {firstName}!</h1>
          <p className="text-muted-foreground">{activePlan.title}</p>
        </div>
        <SubscriptionBanner plan={plan as SubscriptionPlan} hasStripeCustomer={!!stripeCustomerId} />
      </div>

      {/* Resumo da semana */}
      <div className="rounded-2xl border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              Semana {activeWeek.week_number}
            </h2>
            {activeWeek.focus && (
              <p className="text-muted-foreground text-sm">{activeWeek.focus}</p>
            )}
          </div>
          <span className="text-sm text-muted-foreground">{activeWeek.start_date}</span>
        </div>

        <div className="flex gap-6 text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            <span>{activeWeek.total_km} km totais</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Dumbbell className="h-4 w-4" />
            <span>{trainingSessions.length} sessões</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            <span>{completedCount}/{trainingSessions.length} concluídas</span>
          </div>
        </div>

        {/* Barra de progresso */}
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{
              width: trainingSessions.length > 0
                ? `${(completedCount / trainingSessions.length) * 100}%`
                : '0%',
            }}
          />
        </div>
      </div>

      {/* Sessões */}
      <div className="grid gap-4 sm:grid-cols-2">
        {sessions.map((session) => (
          <SessionCard
            key={session.date}
            session={session}
            weeklyPlanId={activeWeek.id}
            feedback={feedbackByDate[session.date] ?? null}
          />
        ))}
      </div>

      {process.env.NODE_ENV === 'development' && (
        <div className="flex justify-center pt-4">
          <DevResetButton />
        </div>
      )}
    </main>
  )
}

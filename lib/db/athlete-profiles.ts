import { createClient } from '@/lib/db/supabase-server'
import type { OnboardingInput } from '@/lib/validations/onboarding'

export async function upsertAthleteProfile(
  userId: string,
  data: OnboardingInput,
): Promise<{ error: string | null }> {
  const supabase = createClient()

  const profileUpdate = await supabase
    .from('profiles')
    .update({ full_name: data.fullName })
    .eq('id', userId)

  if (profileUpdate.error) return { error: profileUpdate.error.message }

  const athleteUpsert = await supabase.from('athlete_profiles').upsert({
    id: userId,
    fitness_level: data.fitnessLevel,
    weekly_mileage_km: data.weeklyMileageKm,
    available_days_per_week: data.availableDaysPerWeek,
    preferred_training_time: data.preferredTrainingTime,
    running_goal: data.runningGoal,
    goal_race_distance: data.goalRaceDistance ?? null,
    goal_race_date: data.goalRaceDate || null,
    injuries: data.injuries ? [data.injuries] : null,
    onboarding_completed_at: new Date().toISOString(),
  })

  if (athleteUpsert.error) return { error: athleteUpsert.error.message }

  return { error: null }
}

export async function getAthleteProfile(
  userId: string,
): Promise<{ data: { onboarding_completed_at: string | null } | null; error: string | null }> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('athlete_profiles')
    .select('onboarding_completed_at')
    .eq('id', userId)
    .maybeSingle()

  return {
    data: data as { onboarding_completed_at: string | null } | null,
    error: error?.message ?? null,
  }
}

import { createClient } from '@/lib/db/supabase-server'
import type { WeeklyPlan, WeeklyPlanInsert } from '@/lib/db/types'

export async function createWeeklyPlan(
  data: WeeklyPlanInsert,
): Promise<{ data: WeeklyPlan | null; error: string | null }> {
  const supabase = createClient()

  const { data: plan, error } = await supabase
    .from('weekly_plans')
    .insert(data)
    .select()
    .single()

  return {
    data: plan as WeeklyPlan | null,
    error: error?.message ?? null,
  }
}

export async function getLatestWeek(
  trainingPlanId: string,
): Promise<{ data: WeeklyPlan | null; error: string | null }> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('weekly_plans')
    .select('*')
    .eq('training_plan_id', trainingPlanId)
    .order('week_number', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    data: data as WeeklyPlan | null,
    error: error?.message ?? null,
  }
}

export async function getActiveWeeklyPlan(
  trainingPlanId: string,
): Promise<{ data: WeeklyPlan | null; error: string | null }> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('weekly_plans')
    .select('*')
    .eq('training_plan_id', trainingPlanId)
    .eq('status', 'active')
    .order('week_number', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    data: data as WeeklyPlan | null,
    error: error?.message ?? null,
  }
}

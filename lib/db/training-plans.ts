import { createClient } from '@/lib/db/supabase-server'
import type { TrainingPlan, TrainingPlanInsert } from '@/lib/db/types'

export async function createTrainingPlan(
  data: TrainingPlanInsert,
): Promise<{ data: TrainingPlan | null; error: string | null }> {
  const supabase = createClient()

  const { data: plan, error } = await supabase
    .from('training_plans')
    .insert(data)
    .select()
    .single()

  return {
    data: plan as TrainingPlan | null,
    error: error?.message ?? null,
  }
}

export async function getActivePlan(
  userId: string,
): Promise<{ data: TrainingPlan | null; error: string | null }> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('training_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    data: data as TrainingPlan | null,
    error: error?.message ?? null,
  }
}

export async function updateTrainingPlanModel(
  planId: string,
  aiModelUsed: string,
): Promise<{ error: string | null }> {
  const supabase = createClient()

  const { error } = await supabase
    .from('training_plans')
    .update({ ai_model_used: aiModelUsed })
    .eq('id', planId)

  return { error: error?.message ?? null }
}

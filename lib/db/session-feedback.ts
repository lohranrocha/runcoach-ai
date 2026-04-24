import { createClient } from '@/lib/db/supabase-server'
import type { SessionFeedback, SessionFeedbackInsert } from '@/lib/db/types'

export async function createSessionFeedback(
  data: SessionFeedbackInsert,
): Promise<{ data: SessionFeedback | null; error: string | null }> {
  const supabase = createClient()

  const { data: feedback, error } = await supabase
    .from('session_feedback')
    .insert(data)
    .select()
    .single()

  return {
    data: feedback as SessionFeedback | null,
    error: error?.message ?? null,
  }
}

export async function getFeedbackForWeek(
  weeklyPlanId: string,
): Promise<{ data: SessionFeedback[]; error: string | null }> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from('session_feedback')
    .select('*')
    .eq('weekly_plan_id', weeklyPlanId)
    .order('session_date', { ascending: true })

  return {
    data: (data as SessionFeedback[]) ?? [],
    error: error?.message ?? null,
  }
}

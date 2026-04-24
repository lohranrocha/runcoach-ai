'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/db/supabase-server'
import { onboardingSchema } from '@/lib/validations/onboarding'
import { upsertAthleteProfile } from '@/lib/db/athlete-profiles'

export async function saveOnboardingAction(
  raw: unknown,
): Promise<{ error: string } | void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const parsed = onboardingSchema.safeParse(raw)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]!.message }
  }

  const { error } = await upsertAthleteProfile(user.id, parsed.data)
  if (error) return { error: 'Erro ao salvar perfil. Tente novamente.' }

  redirect('/dashboard')
}

'use server'

import { redirect } from 'next/navigation'
import { loginSchema, signUpSchema } from '@/lib/validations/auth'
import { signIn, signUp } from '@/lib/auth'

export type AuthActionState = { error: string } | { success: string } | null

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const raw = Object.fromEntries(formData)
  const parsed = loginSchema.safeParse(raw)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]!.message }
  }

  const { error } = await signIn(parsed.data)
  if (error) return { error }

  redirect('/dashboard')
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const raw = Object.fromEntries(formData)
  const parsed = signUpSchema.safeParse(raw)

  if (!parsed.success) {
    return { error: parsed.error.issues[0]!.message }
  }

  const { error, requiresConfirmation } = await signUp(parsed.data)
  if (error) return { error }

  if (requiresConfirmation) {
    return { success: 'Cadastro realizado! Verifique seu e-mail para confirmar a conta.' }
  }

  redirect('/onboarding')
}

import { createClient } from '@/lib/db/supabase-server'
import type { LoginInput, SignUpInput } from '@/lib/validations/auth'

type AuthResult = { error: string | null }

export async function signIn({ email, password }: LoginInput): Promise<AuthResult> {
  const supabase = createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    if (error.message === 'Invalid login credentials') {
      return { error: 'E-mail ou senha incorretos' }
    }
    return { error: 'Erro ao entrar. Tente novamente.' }
  }

  return { error: null }
}

export async function signUp({ email, password, fullName }: SignUpInput): Promise<AuthResult & { requiresConfirmation: boolean }> {
  const supabase = createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  })

  if (error) {
    if (error.message.includes('already registered')) {
      return { error: 'Este e-mail já está cadastrado', requiresConfirmation: false }
    }
    return { error: 'Erro ao criar conta. Tente novamente.', requiresConfirmation: false }
  }

  // session null significa que o Supabase exige confirmação de e-mail
  const requiresConfirmation = !data.session
  return { error: null, requiresConfirmation }
}

export async function signOut(): Promise<void> {
  const supabase = createClient()
  await supabase.auth.signOut()
}

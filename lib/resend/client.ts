import { Resend } from 'resend'

let resend: Resend | null = null

export function getResendClient(): Resend {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY não configurada')
  }
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY)
  return resend
}

// Endereço remetente — configurar domínio no Resend Dashboard
export const FROM_EMAIL = 'George <george@runcoach.ai>'

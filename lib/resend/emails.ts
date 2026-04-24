import { getResendClient, FROM_EMAIL } from './client'

type SendResult = { error: string | null }

export async function sendWelcomeEmail(
  to: string,
  firstName: string,
): Promise<SendResult> {
  try {
    const resend = getResendClient()
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: 'Bem-vindo ao RunCoach AI 🏃',
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="font-size: 24px; font-weight: 700; margin-bottom: 8px;">
            Olá, ${firstName}!
          </h1>
          <p style="color: #666; margin-bottom: 24px;">
            Sou o George, seu coach de corrida com IA. Estou aqui para criar planos de treino
            totalmente personalizados para você — baseados no seu nível, objetivo e disponibilidade.
          </p>
          <p style="color: #666; margin-bottom: 24px;">
            Para começar, acesse o seu dashboard e gere o seu primeiro plano da semana.
            Vou analisar o seu perfil e montar um treino feito especialmente para você.
          </p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/dashboard"
             style="display: inline-block; background: #000; color: #fff; padding: 12px 24px;
                    border-radius: 6px; text-decoration: none; font-weight: 600;">
            Ir para o dashboard
          </a>
          <p style="color: #999; font-size: 12px; margin-top: 40px;">
            RunCoach AI · Você recebeu este e-mail por criar uma conta.
          </p>
        </div>
      `,
    })
    return { error: null }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro ao enviar e-mail' }
  }
}

export async function sendPlanReadyEmail(
  to: string,
  firstName: string,
): Promise<SendResult> {
  try {
    const resend = getResendClient()
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: 'Seu plano da semana está pronto ✅',
      html: `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="font-size: 24px; font-weight: 700; margin-bottom: 8px;">
            ${firstName}, seu plano está pronto!
          </h1>
          <p style="color: #666; margin-bottom: 24px;">
            Acabei de preparar o seu plano de treino da semana. Acesse o dashboard para
            ver as sessões detalhadas — com distâncias, paces e zonas de treino.
          </p>
          <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/dashboard"
             style="display: inline-block; background: #000; color: #fff; padding: 12px 24px;
                    border-radius: 6px; text-decoration: none; font-weight: 600;">
            Ver meu plano
          </a>
          <p style="color: #999; font-size: 12px; margin-top: 40px;">
            RunCoach AI · George, seu coach de corrida com IA.
          </p>
        </div>
      `,
    })
    return { error: null }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Erro ao enviar e-mail' }
  }
}

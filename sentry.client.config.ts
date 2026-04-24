import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  // Captura 10% das transações em produção para não estourar a cota
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
  // Não logar em dev para não poluir o console
  enabled: process.env.NODE_ENV === 'production',
})

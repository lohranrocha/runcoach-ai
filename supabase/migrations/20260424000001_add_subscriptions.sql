-- =============================================================
-- Migration: Campos de assinatura Stripe na tabela profiles
-- =============================================================

ALTER TABLE public.profiles
  ADD COLUMN stripe_customer_id       TEXT UNIQUE,
  ADD COLUMN stripe_subscription_id   TEXT UNIQUE,
  ADD COLUMN subscription_status      TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN subscription_plan        TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN subscription_period_end  TIMESTAMPTZ;

-- Índice para lookup rápido pelo customer do Stripe (usado nos webhooks)
CREATE INDEX idx_profiles_stripe_customer_id ON public.profiles(stripe_customer_id);

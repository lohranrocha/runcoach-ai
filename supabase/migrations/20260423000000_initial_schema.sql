-- =============================================================
-- Migration: Schema inicial do RunCoach AI
-- =============================================================

-- Enums
CREATE TYPE public.fitness_level AS ENUM ('beginner', 'intermediate', 'advanced', 'elite');
CREATE TYPE public.race_distance AS ENUM ('5k', '10k', 'half_marathon', 'marathon', 'ultra');
CREATE TYPE public.training_time AS ENUM ('morning', 'afternoon', 'evening');
CREATE TYPE public.plan_status AS ENUM ('draft', 'active', 'completed', 'archived');
CREATE TYPE public.weekly_plan_status AS ENUM ('pending', 'active', 'completed');

-- =============================================================
-- profiles
-- Espelha auth.users e guarda dados públicos do usuário.
-- =============================================================
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: usuário vê apenas seu próprio perfil"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles: usuário atualiza apenas seu próprio perfil"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Cria profile automaticamente ao cadastrar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================================
-- athlete_profiles
-- Dados de corrida do atleta, coletados no onboarding.
-- =============================================================
CREATE TABLE public.athlete_profiles (
  id                       UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  date_of_birth            DATE,
  fitness_level            public.fitness_level NOT NULL DEFAULT 'beginner',
  weekly_mileage_km        INTEGER NOT NULL DEFAULT 0,
  running_goal             TEXT NOT NULL DEFAULT '',
  goal_race_distance       public.race_distance,
  goal_race_date           DATE,
  injuries                 TEXT[],
  available_days_per_week  INTEGER NOT NULL DEFAULT 3 CHECK (available_days_per_week BETWEEN 1 AND 7),
  preferred_training_time  public.training_time NOT NULL DEFAULT 'morning',
  onboarding_completed_at  TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.athlete_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "athlete_profiles: usuário vê apenas seu próprio perfil"
  ON public.athlete_profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "athlete_profiles: usuário insere apenas seu próprio perfil"
  ON public.athlete_profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "athlete_profiles: usuário atualiza apenas seu próprio perfil"
  ON public.athlete_profiles FOR UPDATE
  USING (auth.uid() = id);

-- =============================================================
-- training_plans
-- Plano de treino gerado pela IA para um objetivo específico.
-- =============================================================
CREATE TABLE public.training_plans (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title              TEXT NOT NULL,
  description        TEXT,
  goal_race_distance TEXT,
  goal_race_date     DATE,
  start_date         DATE NOT NULL,
  end_date           DATE NOT NULL,
  status             public.plan_status NOT NULL DEFAULT 'draft',
  ai_model_used      TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.training_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "training_plans: usuário vê apenas seus planos"
  ON public.training_plans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "training_plans: usuário cria apenas seus planos"
  ON public.training_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "training_plans: usuário atualiza apenas seus planos"
  ON public.training_plans FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "training_plans: usuário deleta apenas seus planos"
  ON public.training_plans FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_training_plans_user_id ON public.training_plans(user_id);

-- =============================================================
-- weekly_plans
-- Semana de treino dentro de um plano, com sessões em JSONB.
-- =============================================================
CREATE TABLE public.weekly_plans (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  training_plan_id UUID NOT NULL REFERENCES public.training_plans(id) ON DELETE CASCADE,
  user_id          UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  week_number      INTEGER NOT NULL,
  start_date       DATE NOT NULL,
  total_km         NUMERIC(6,2) NOT NULL DEFAULT 0,
  focus            TEXT,
  sessions         JSONB NOT NULL DEFAULT '[]',
  status           public.weekly_plan_status NOT NULL DEFAULT 'pending',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (training_plan_id, week_number)
);

ALTER TABLE public.weekly_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "weekly_plans: usuário vê apenas seus planos semanais"
  ON public.weekly_plans FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "weekly_plans: usuário cria apenas seus planos semanais"
  ON public.weekly_plans FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "weekly_plans: usuário atualiza apenas seus planos semanais"
  ON public.weekly_plans FOR UPDATE
  USING (auth.uid() = user_id);

CREATE INDEX idx_weekly_plans_training_plan_id ON public.weekly_plans(training_plan_id);
CREATE INDEX idx_weekly_plans_user_id ON public.weekly_plans(user_id);

-- =============================================================
-- session_feedback
-- Feedback pós-treino do atleta sobre uma sessão específica.
-- =============================================================
CREATE TABLE public.session_feedback (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  weekly_plan_id   UUID NOT NULL REFERENCES public.weekly_plans(id) ON DELETE CASCADE,
  user_id          UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_date     DATE NOT NULL,
  completed        BOOLEAN NOT NULL DEFAULT FALSE,
  perceived_effort INTEGER CHECK (perceived_effort BETWEEN 1 AND 10),
  notes            TEXT,
  ai_summary       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.session_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "session_feedback: usuário vê apenas seu feedback"
  ON public.session_feedback FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "session_feedback: usuário insere apenas seu feedback"
  ON public.session_feedback FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "session_feedback: usuário atualiza apenas seu feedback"
  ON public.session_feedback FOR UPDATE
  USING (auth.uid() = user_id);

CREATE INDEX idx_session_feedback_weekly_plan_id ON public.session_feedback(weekly_plan_id);
CREATE INDEX idx_session_feedback_user_id ON public.session_feedback(user_id);

-- =============================================================
-- Trigger de updated_at automático
-- =============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_athlete_profiles_updated_at
  BEFORE UPDATE ON public.athlete_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_training_plans_updated_at
  BEFORE UPDATE ON public.training_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

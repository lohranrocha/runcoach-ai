// Tipos manuais por enquanto.
// Substituir pelo gerado automaticamente após: npx supabase gen types typescript --local > lib/db/types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

// Estrutura mínima exigida pelo @supabase/supabase-js para o generic <Database>
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: ProfileInsert
        Update: ProfileUpdate
        Relationships: []
      }
      athlete_profiles: {
        Row: AthleteProfile
        Insert: AthleteProfileInsert
        Update: AthleteProfileUpdate
        Relationships: []
      }
      training_plans: {
        Row: TrainingPlan
        Insert: TrainingPlanInsert
        Update: TrainingPlanUpdate
        Relationships: []
      }
      weekly_plans: {
        Row: WeeklyPlan
        Insert: WeeklyPlanInsert
        Update: WeeklyPlanUpdate
        Relationships: []
      }
      session_feedback: {
        Row: SessionFeedback
        Insert: SessionFeedbackInsert
        Update: SessionFeedbackUpdate
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      fitness_level: 'beginner' | 'intermediate' | 'advanced' | 'elite'
      race_distance: '5k' | '10k' | 'half_marathon' | 'marathon' | 'ultra'
      training_time: 'morning' | 'afternoon' | 'evening'
      plan_status: 'draft' | 'active' | 'completed' | 'archived'
      weekly_plan_status: 'pending' | 'active' | 'completed'
    }
    CompositeTypes: Record<string, never>
  }
}

export type Profile = {
  id: string
  full_name: string | null
  avatar_url: string | null
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  subscription_status: string
  subscription_plan: string
  subscription_period_end: string | null
  created_at: string
  updated_at: string
}
export type ProfileInsert = Partial<Profile> & { id: string }
export type ProfileUpdate = Partial<Omit<Profile, 'id' | 'created_at'>>

export type AthleteProfile = {
  id: string
  date_of_birth: string | null
  fitness_level: Database['public']['Enums']['fitness_level']
  weekly_mileage_km: number
  running_goal: string
  goal_race_distance: Database['public']['Enums']['race_distance'] | null
  goal_race_date: string | null
  injuries: string[] | null
  available_days_per_week: number
  preferred_training_time: Database['public']['Enums']['training_time']
  onboarding_completed_at: string | null
  created_at: string
  updated_at: string
}
export type AthleteProfileInsert = Partial<AthleteProfile> & { id: string }
export type AthleteProfileUpdate = Partial<Omit<AthleteProfile, 'id' | 'created_at'>>

export type TrainingPlan = {
  id: string
  user_id: string
  title: string
  description: string | null
  goal_race_distance: string | null
  goal_race_date: string | null
  start_date: string
  end_date: string
  status: Database['public']['Enums']['plan_status']
  ai_model_used: string | null
  created_at: string
  updated_at: string
}
export type TrainingPlanInsert = Omit<TrainingPlan, 'id' | 'created_at' | 'updated_at'> & { id?: string }
export type TrainingPlanUpdate = Partial<Omit<TrainingPlan, 'id' | 'user_id' | 'created_at'>>

export type WeeklyPlan = {
  id: string
  training_plan_id: string
  user_id: string
  week_number: number
  start_date: string
  total_km: number
  focus: string | null
  sessions: Json
  status: Database['public']['Enums']['weekly_plan_status']
  created_at: string
}
export type WeeklyPlanInsert = Omit<WeeklyPlan, 'id' | 'created_at'> & { id?: string }
export type WeeklyPlanUpdate = Partial<Omit<WeeklyPlan, 'id' | 'training_plan_id' | 'user_id' | 'created_at'>>

export type SessionType =
  | 'easy_run'
  | 'tempo'
  | 'intervals'
  | 'long_run'
  | 'recovery'
  | 'rest'
  | 'cross_training'

export type TrainingSession = {
  day_of_week: number        // 1=segunda, 7=domingo
  date: string               // YYYY-MM-DD
  type: SessionType
  title: string
  distance_km: number | null
  duration_min: number | null
  pace_target: string | null
  training_zone: string | null  // ex: "Zona 2 — Aeróbico base"
  description: string
}

export type SessionFeedback = {
  id: string
  weekly_plan_id: string
  user_id: string
  session_date: string
  completed: boolean
  perceived_effort: number | null
  notes: string | null
  ai_summary: string | null
  created_at: string
}
export type SessionFeedbackInsert = Omit<SessionFeedback, 'id' | 'created_at'> & { id?: string }
export type SessionFeedbackUpdate = Partial<Omit<SessionFeedback, 'id' | 'user_id' | 'created_at'>>

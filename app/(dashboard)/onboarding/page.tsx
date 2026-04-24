import { createClient } from '@/lib/db/supabase-server'
import { redirect } from 'next/navigation'
import { getAthleteProfile } from '@/lib/db/athlete-profiles'
import { OnboardingForm } from './_components/onboarding-form'

export default async function OnboardingPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await getAthleteProfile(user.id)
  if (profile?.onboarding_completed_at) redirect('/dashboard')

  const { data: profileData } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">Vamos montar seu perfil</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Isso leva 2 minutos e permite que a IA personalize seus treinos.
          </p>
        </div>
        <OnboardingForm initialFullName={profileData?.full_name ?? ''} />
      </div>
    </main>
  )
}

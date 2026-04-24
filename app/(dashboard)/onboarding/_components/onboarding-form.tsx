'use client'

import { useState, useTransition } from 'react'
import { saveOnboardingAction } from '../actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

type FormData = {
  fullName: string
  fitnessLevel: string
  weeklyMileageKm: string
  availableDaysPerWeek: string
  preferredTrainingTime: string
  runningGoal: string
  goalRaceDistance: string
  goalRaceDate: string
  injuries: string
}

const TOTAL_STEPS = 3

const fitnessLevels = [
  { value: 'beginner', label: 'Iniciante — corro há menos de 1 ano' },
  { value: 'intermediate', label: 'Intermediário — corro regularmente há 1-3 anos' },
  { value: 'advanced', label: 'Avançado — corro há mais de 3 anos' },
  { value: 'elite', label: 'Elite — compito regularmente' },
]

const trainingTimes = [
  { value: 'morning', label: 'Manhã' },
  { value: 'afternoon', label: 'Tarde' },
  { value: 'evening', label: 'Noite' },
]

const raceDistances = [
  { value: '5k', label: '5 km' },
  { value: '10k', label: '10 km' },
  { value: 'half_marathon', label: 'Meia maratona (21 km)' },
  { value: 'marathon', label: 'Maratona (42 km)' },
  { value: 'ultra', label: 'Ultra' },
]

const selectClass =
  'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

const textareaClass =
  'flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

export function OnboardingForm({ initialFullName }: { initialFullName: string }) {
  const [step, setStep] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [formData, setFormData] = useState<FormData>({
    fullName: initialFullName,
    fitnessLevel: '',
    weeklyMileageKm: '',
    availableDaysPerWeek: '3',
    preferredTrainingTime: '',
    runningGoal: '',
    goalRaceDistance: '',
    goalRaceDate: '',
    injuries: '',
  })

  const update = (key: keyof FormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => setFormData((prev) => ({ ...prev, [key]: e.target.value }))

  const handleNext = () => {
    setError(null)
    setStep((s) => s + 1)
  }

  const handleBack = () => {
    setError(null)
    setStep((s) => s - 1)
  }

  const handleSubmit = () => {
    startTransition(async () => {
      const result = await saveOnboardingAction({
        ...formData,
        weeklyMileageKm: Number(formData.weeklyMileageKm),
        availableDaysPerWeek: Number(formData.availableDaysPerWeek),
        goalRaceDistance: formData.goalRaceDistance || undefined,
        goalRaceDate: formData.goalRaceDate || undefined,
        injuries: formData.injuries || undefined,
      })
      if (result?.error) setError(result.error)
    })
  }

  return (
    <div className="space-y-6">
      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Etapa {step} de {TOTAL_STEPS}</span>
          <span>{Math.round((step / TOTAL_STEPS) * 100)}%</span>
        </div>
        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-300"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      {/* Step 1: Perfil básico */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sobre você</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="fullName">Nome completo</Label>
              <Input
                id="fullName"
                value={formData.fullName}
                onChange={update('fullName')}
                placeholder="João Silva"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fitnessLevel">Nível de condicionamento</Label>
              <select
                id="fitnessLevel"
                value={formData.fitnessLevel}
                onChange={update('fitnessLevel')}
                className={selectClass}
              >
                <option value="">Selecione seu nível...</option>
                {fitnessLevels.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="preferredTrainingTime">Horário preferido para treinar</Label>
              <select
                id="preferredTrainingTime"
                value={formData.preferredTrainingTime}
                onChange={update('preferredTrainingTime')}
                className={selectClass}
              >
                <option value="">Selecione o horário...</option>
                {trainingTimes.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </CardContent>
          <CardFooter>
            <Button
              className="w-full"
              onClick={handleNext}
              disabled={!formData.fullName || !formData.fitnessLevel || !formData.preferredTrainingTime}
            >
              Próximo
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 2: Hábitos de treino */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Seu histórico de corrida</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="weeklyMileageKm">Quantos km você corre por semana atualmente?</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="weeklyMileageKm"
                  type="number"
                  min={0}
                  max={300}
                  value={formData.weeklyMileageKm}
                  onChange={update('weeklyMileageKm')}
                  placeholder="0"
                  className="w-28"
                />
                <span className="text-sm text-muted-foreground">km / semana</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="availableDaysPerWeek">Dias disponíveis para treinar por semana</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="availableDaysPerWeek"
                  type="number"
                  min={1}
                  max={7}
                  value={formData.availableDaysPerWeek}
                  onChange={update('availableDaysPerWeek')}
                  className="w-20"
                />
                <span className="text-sm text-muted-foreground">dias</span>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="injuries">Lesões ou restrições físicas <span className="text-muted-foreground">(opcional)</span></Label>
              <textarea
                id="injuries"
                value={formData.injuries}
                onChange={update('injuries')}
                placeholder="Ex: tendinite no joelho direito, dor lombar..."
                className={textareaClass}
                rows={3}
              />
            </div>
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button variant="outline" onClick={handleBack} className="flex-1">
              Voltar
            </Button>
            <Button
              onClick={handleNext}
              className="flex-1"
              disabled={!formData.weeklyMileageKm || !formData.availableDaysPerWeek}
            >
              Próximo
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 3: Objetivo */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Seu objetivo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-md">{error}</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="runningGoal">O que você quer alcançar com a corrida?</Label>
              <textarea
                id="runningGoal"
                value={formData.runningGoal}
                onChange={update('runningGoal')}
                placeholder="Ex: Completar minha primeira maratona em menos de 4 horas até dezembro..."
                className={textareaClass}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="goalRaceDistance">Distância alvo <span className="text-muted-foreground">(opcional)</span></Label>
              <select
                id="goalRaceDistance"
                value={formData.goalRaceDistance}
                onChange={update('goalRaceDistance')}
                className={selectClass}
              >
                <option value="">Nenhuma prova específica</option>
                {raceDistances.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
            {formData.goalRaceDistance && (
              <div className="space-y-2">
                <Label htmlFor="goalRaceDate">Data da prova <span className="text-muted-foreground">(opcional)</span></Label>
                <Input
                  id="goalRaceDate"
                  type="date"
                  value={formData.goalRaceDate}
                  onChange={update('goalRaceDate')}
                />
              </div>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            <Button variant="outline" onClick={handleBack} className="flex-1" disabled={isPending}>
              Voltar
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1"
              disabled={!formData.runningGoal || formData.runningGoal.length < 10 || isPending}
            >
              {isPending ? 'Salvando...' : 'Criar meu perfil'}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}

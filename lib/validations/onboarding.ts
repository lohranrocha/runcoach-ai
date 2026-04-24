import { z } from 'zod'

export const onboardingSchema = z.object({
  fullName: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').max(100),
  fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced', 'elite']),
  weeklyMileageKm: z.coerce.number().int().min(0, 'Mínimo 0 km').max(300, 'Máximo 300 km'),
  availableDaysPerWeek: z.coerce.number().int().min(1, 'Mínimo 1 dia').max(7, 'Máximo 7 dias'),
  preferredTrainingTime: z.enum(['morning', 'afternoon', 'evening']),
  runningGoal: z.string().min(10, 'Descreva seu objetivo com pelo menos 10 caracteres').max(500),
  goalRaceDistance: z.enum(['5k', '10k', 'half_marathon', 'marathon', 'ultra']).optional(),
  goalRaceDate: z.string().optional(),
  injuries: z.string().max(500).optional(),
})

export type OnboardingInput = z.infer<typeof onboardingSchema>

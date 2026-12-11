import { exerciseLibrary } from './exerciseLibrary'
import { translate, type MessageKey } from '../i18n/catalog'
import { translateExerciseText } from '../i18n/exercises'
import type { WorkoutProgram } from '../types/workoutProgram'

// Kept outside the registry. A personal copy is created only when requested.
const movementIds = ['incline-push-up', 'glute-bridge', 'calf-raise'] as const

export const starterMovements = movementIds.map((id) => {
  const exercise = exerciseLibrary.find((entry) => entry.id === id)
  if (!exercise) throw new Error(`Missing starter exercise: ${id}`)
  return exercise
})

const bilingual = (key: MessageKey) =>
  `${translate('en', key)} (${translate('vi', key)})`

export function createStarterWorkout(): WorkoutProgram {
  return {
    id: 'bodyweight-basics',
    name: bilingual('setup.starter.name'),
    version: '1.0.0',
    updatedAt: '2026-12-11',
    description: bilingual('setup.starter.description'),
    trainingLocations: ['home', 'gym'],
    days: [{
      day: 1,
      name: bilingual('setup.starter.session'),
      estimatedTime: '10 min',
      focus: ['Chest', 'Glutes', 'Calves'],
      exercises: starterMovements.map((exercise) => {
        const withTranslation = (value: string) =>
          `${value} (${translateExerciseText(value, exercise.name, 'vi')})`
        return {
          id: exercise.id,
          name: withTranslation(exercise.name),
          sets: 2,
          repRange: '5-8',
          restSeconds: 60,
          muscleGroup: exercise.primaryMuscles.join(' / '),
          equipment: exercise.id === 'incline-push-up' ? 'Bodyweight / Bench' : 'Bodyweight',
          formTips: [withTranslation(exercise.formCue)],
        }
      }),
    }],
  }
}

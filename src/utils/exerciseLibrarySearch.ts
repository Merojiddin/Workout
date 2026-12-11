import type { LibraryExercise } from '../data/exerciseLibrary'
import { translate } from '../i18n/catalog'
import {
  getExerciseName,
  translateCategory,
  translateDifficulty,
  translateEquipment,
  translateExerciseText,
  translateMuscles,
} from '../i18n/exercises'
import { LANGUAGE_CODES } from '../i18n/languages'

function normalize(text: string) {
  return text.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function foldAccents(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}

export function buildExerciseSearchIndex(library: LibraryExercise[]) {
  return library.map((exercise) => {
    const labels = LANGUAGE_CODES.flatMap((language) => [
      getExerciseName(exercise, language),
      translateCategory(exercise.category, language),
      translateDifficulty(exercise.difficulty, language),
      ...exercise.equipment.map((item) => translateEquipment(item, language)),
      needsNoEquipment(exercise) ? translate(language, 'library.filter.noEquipment') : '',
      ...translateMuscles(exercise.primaryMuscles, language),
      ...translateMuscles(exercise.secondaryMuscles, language),
      translateExerciseText(exercise.formCue, exercise.name, language),
    ])
    const text = normalize(labels.join(' '))
    return { exercise, text, folded: foldAccents(text) }
  })
}

export function searchLibraryExercises(
  index: ReturnType<typeof buildExerciseSearchIndex>,
  searchTerm: string,
) {
  const query = normalize(searchTerm)
  // Keep “tạ đơn” (dumbbells) distinct from “tạ đòn” (barbell) when
  // accents are supplied. A plain-keyboard “ta don” can match either.
  const key = query === foldAccents(query) ? 'folded' : 'text'
  return index
    .filter((entry) => entry[key].includes(query))
    .map((entry) => entry.exercise)
}

export function needsNoEquipment(exercise: LibraryExercise) {
  return exercise.equipment.length > 0 && exercise.equipment.every((item) => item === 'Bodyweight')
}

import { RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ExerciseCard } from '../components/ExerciseCard'
import { ExerciseDetailModal } from '../components/ExerciseDetailModal'
import { ExerciseFilters, type EquipmentFilter, type MediaFilter } from '../components/ExerciseFilters'
import {
  type Difficulty,
  type ExerciseCategory,
  type LibraryExercise,
} from '../data/exerciseLibrary'
import { useLanguage } from '../i18n'
import {
  buildExerciseSearchIndex,
  needsNoEquipment,
  searchLibraryExercises,
} from '../utils/exerciseLibrarySearch'
import { getExerciseVideo } from '../utils/mediaUtils'
import './ExerciseLibrary.css'
import {
  getCustomExerciseLibraryOverrides,
  getEffectiveExerciseLibrary,
  saveCustomExerciseLibrary,
} from '../utils/settingsUtils'

type CategoryFilter = ExerciseCategory | 'All'
type DifficultyFilter = Difficulty | 'All'

export function ExerciseLibrary() {
  const { t } = useLanguage()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All')
  const [selectedEquipment, setSelectedEquipment] =
    useState<EquipmentFilter>('All')
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyFilter>('All')
  const [selectedMedia, setSelectedMedia] = useState<MediaFilter>('All')
  const [viewingExercise, setViewingExercise] = useState<LibraryExercise | null>(
    null,
  )
  const [library, setLibrary] = useState<LibraryExercise[]>(() =>
    getEffectiveExerciseLibrary(),
  )

  function handleExerciseUpdate(updated: LibraryExercise) {
    const currentOverrides = getCustomExerciseLibraryOverrides() as LibraryExercise[]
    const nextOverrides = currentOverrides.some(
      (exercise) => exercise.id === updated.id,
    )
      ? currentOverrides.map((exercise) =>
          exercise.id === updated.id ? updated : exercise,
        )
      : [...currentOverrides, updated]

    saveCustomExerciseLibrary(
      getCustomExerciseLibraryOverrides(nextOverrides),
    )
    const effectiveLibrary = getEffectiveExerciseLibrary() as LibraryExercise[]
    setLibrary(effectiveLibrary)
    setViewingExercise(
      effectiveLibrary.find((exercise) => exercise.id === updated.id) ?? null,
    )
  }

  const filtersActive =
    searchTerm.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedEquipment !== 'All' ||
    selectedDifficulty !== 'All' ||
    selectedMedia !== 'All'

  const searchIndex = useMemo(() => buildExerciseSearchIndex(library), [library])
  const filteredExercises = useMemo(() => {
    return searchLibraryExercises(searchIndex, searchTerm).filter((exercise) => {
      const matchesCategory =
        selectedCategory === 'All' ||
        exercise.category === selectedCategory ||
        (selectedCategory === 'Posture' && exercise.postureFocus === true)

      const matchesEquipment =
        selectedEquipment === 'All' ||
        (selectedEquipment === 'No equipment'
          ? needsNoEquipment(exercise)
          : exercise.equipment.includes(selectedEquipment))

      const matchesDifficulty =
        selectedDifficulty === 'All' ||
        exercise.difficulty === selectedDifficulty

      const matchesMedia =
        selectedMedia === 'All' ||
        (selectedMedia === 'Has video' && getExerciseVideo(exercise) !== '') ||
        (selectedMedia === 'Has image' &&
          typeof exercise.imageUrl === 'string' &&
          exercise.imageUrl.trim() !== '' &&
          !exercise.imageUrl.trim().startsWith('/exercise-placeholders/'))

      return matchesCategory && matchesEquipment && matchesDifficulty && matchesMedia
    })
  }, [
    searchIndex,
    searchTerm,
    selectedCategory,
    selectedEquipment,
    selectedDifficulty,
    selectedMedia,
  ])

  function resetFilters() {
    setSearchTerm('')
    setSelectedCategory('All')
    setSelectedEquipment('All')
    setSelectedDifficulty('All')
    setSelectedMedia('All')
  }

  return (
    <section className="exercise-library-page">
      <header className="progress-hero">
        <div>
          <h1>{t('library.title')}</h1>
          <p>{t('library.subtitle')}</p>
        </div>
      </header>

      <ExerciseFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedEquipment={selectedEquipment}
        setSelectedEquipment={setSelectedEquipment}
        selectedDifficulty={selectedDifficulty}
        setSelectedDifficulty={setSelectedDifficulty}
        selectedMedia={selectedMedia}
        setSelectedMedia={setSelectedMedia}
      />

      <div className="exercise-results-row">
        <p className="exercise-results-count" role="status" aria-atomic="true">
          {t('library.resultCount', { count: filteredExercises.length })}
        </p>
        {filtersActive ? (
          <button
            className="exercise-reset-button"
            onClick={resetFilters}
            type="button"
          >
            <RotateCcw size={16} strokeWidth={2.4} aria-hidden="true" />
            {t('library.resetFilters')}
          </button>
        ) : null}
      </div>

      {filteredExercises.length > 0 ? (
        <div className="exercise-grid">
          {filteredExercises.map((exercise) => (
            <ExerciseCard
              exercise={exercise}
              key={exercise.id}
              onView={setViewingExercise}
            />
          ))}
        </div>
      ) : (
        <div className="exercise-empty-state">
          <p>{t('library.empty')}</p>
          <button
            className="workout-secondary-button"
            onClick={resetFilters}
            type="button"
          >
            <RotateCcw size={18} strokeWidth={2.4} aria-hidden="true" />
            {t('library.resetFilters')}
          </button>
        </div>
      )}

      {viewingExercise ? (
        <ExerciseDetailModal
          exercise={viewingExercise}
          onClose={() => setViewingExercise(null)}
          onUpdateExercise={handleExerciseUpdate}
        />
      ) : null}
    </section>
  )
}

import { Plus } from 'lucide-react'
import type { Ref } from 'react'
import { useT } from '../i18n'
import type { ExerciseLoggingMode } from '../utils/exerciseLoggingUtils'
import type { ActiveSet } from '../utils/liveWorkoutUtils'

export interface OptionalSetLogValues {
  reps: number | null
  timeSeconds: number | null
  weightKg: number | null
}

interface OptionalSetLogProps {
  formId: string
  loggingMode: ExerciseLoggingMode
  initialData?: Partial<ActiveSet>
  primaryInputRef: Ref<HTMLInputElement>
  onSubmit: (values: OptionalSetLogValues) => void
  onAddSet: () => void
}

/** The completion button submits the displayed values, including untouched defaults. */
export function OptionalSetLog({
  formId,
  loggingMode,
  initialData,
  primaryInputRef,
  onSubmit,
  onAddSet,
}: OptionalSetLogProps) {
  const t = useT()
  const timed = loggingMode === 'duration'

  return (
    <form
      aria-label={t('live.log.aria')}
      className="optional-log"
      id={formId}
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const primary = readNumber(data, 'primary')
        onSubmit({
          reps: timed ? null : primary,
          timeSeconds: timed ? primary : null,
          weightKg: readNumber(data, 'weight'),
        })
      }}
    >
      <label className="optional-log__field" htmlFor="optional-log-primary">
        <span>{timed ? t('live.log.seconds') : t('live.log.reps')}</span>
        <input
          defaultValue={(timed ? initialData?.timeSeconds : initialData?.reps) ?? ''}
          id="optional-log-primary"
          inputMode="numeric"
          min={0}
          name="primary"
          placeholder="–"
          ref={primaryInputRef}
          step="any"
          type="number"
        />
      </label>

      <label className="optional-log__field" htmlFor="optional-log-weight">
        <span>{t('live.log.weight')}</span>
        <input
          defaultValue={initialData?.weightKg ?? ''}
          id="optional-log-weight"
          inputMode="decimal"
          min={0}
          name="weight"
          placeholder="–"
          step="any"
          type="number"
        />
      </label>

      <button
        aria-label={t('live.log.addSet')}
        className="optional-log__add"
        onClick={onAddSet}
        type="button"
      >
        <Plus size={22} strokeWidth={2.6} aria-hidden="true" />
      </button>
    </form>
  )
}

function readNumber(data: FormData, name: string): number | null {
  const raw = data.get(name)
  return typeof raw === 'string' && raw !== '' ? Number(raw) : null
}

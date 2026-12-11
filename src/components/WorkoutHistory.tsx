import { ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { LoggedSet, WorkoutSession } from '../data/workoutSessions'
import { formatDate, formatNumber, t, useT } from '../i18n'
import { getSessionDate, getSessionDay } from '../utils/progressUtils'
import { countWorkedSets, isWorkedSet } from '../utils/trainingProgressUtils'
import './WorkoutHistory.css'

const PAGE_SIZE = 5

export function WorkoutHistory({ sessions }: { sessions: WorkoutSession[] }) {
  const translate = useT()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const newestFirst = useMemo(() => [...sessions].sort((left, right) =>
    (getSessionDate(right).getTime() || 0) - (getSessionDate(left).getTime() || 0),
  ), [sessions])

  return (
    <article aria-labelledby="workout-history-title" className="progress-card workout-history">
      <h2 id="workout-history-title">{translate('progress.history')}</h2>
      {newestFirst.length === 0 && <p className="progress-empty">{translate('progress.historyEmpty')}</p>}
      {newestFirst.slice(0, visibleCount).map((session, index) => {
        const day = getSessionDay(session)
        const dateLabel = formatDate(day + 'T12:00:00', { dateStyle: 'medium' })
        const setCount = countWorkedSets([session])
        return (
          <details key={session.id || index}>
            <summary>
              <span className="workout-history__summary">
                <strong>{session.workoutName || translate('unfinished.workoutFallback')}</strong>
                <small>
                  {dateLabel && <><time dateTime={day}>{dateLabel}</time> · </>}
                  {translate('progress.focusSets', { count: setCount })}
                </small>
              </span>
              <ChevronDown size={18} aria-hidden="true" />
            </summary>
            <div className="workout-history__details">
              {setCount === 0 && <p className="progress-empty">{translate('progress.historyNoSets')}</p>}
              {(Array.isArray(session.exercises) ? session.exercises : []).map((exercise, exerciseIndex) => {
                const sets = Array.isArray(exercise?.sets) ? exercise.sets : []
                if (!sets.some(isWorkedSet)) return null

                return (
                  <div key={exerciseIndex}>
                    <h3>{exercise.exerciseName || translate('live.exerciseFallback')}</h3>
                    <ul>
                      {sets.map((set, setIndex) => isWorkedSet(set) && (
                        <li key={setIndex}>
                          <span>{translate('progress.historySet', { number: set.setNumber || setIndex + 1 })}</span>
                          <span>{describeSet(set)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              })}
            </div>
          </details>
        )
      })}
      {visibleCount < newestFirst.length && (
        <button
          className="workout-secondary-button"
          onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
          type="button"
        >
          {translate('progress.historyEarlier')}
        </button>
      )}
    </article>
  )
}

function describeSet(set: LoggedSet) {
  const values: string[] = []
  const reps = Number(set.reps)
  if (reps > 0 && Number.isFinite(reps)) {
    values.push(formatNumber(reps) + ' ' + t('unit.reps', { count: reps }))
  }
  const seconds = Number(set.timeSeconds)
  if (seconds > 0 && Number.isFinite(seconds)) {
    values.push(formatNumber(seconds) + ' ' + t('unit.seconds'))
  }
  if (set.weightKg != null && String(set.weightKg).trim() !== '' && Number.isFinite(Number(set.weightKg))) {
    values.push(formatNumber(Number(set.weightKg)) + ' ' + t('unit.kg'))
  }
  return values.length ? values.join(' · ') : t('live.sets.done')
}

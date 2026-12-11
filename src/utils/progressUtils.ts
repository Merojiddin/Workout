import { WORKOUT_SESSIONS_KEY, type WorkoutSession } from '../data/workoutSessions'
import type { Exercise, WorkoutDay } from '../data/workoutPlan'
import { isRestDay } from './activeWorkoutProgram'
import { toLocalIsoDate } from './dateUtils'
import { safeGetJSON, safeSetJSON } from './storageUtils'

export interface WeeklyCompletionPoint {
  completed: number
  /** ISO weekday, 1 = Monday .. 7 = Sunday. The label is the UI's business. */
  dayIndex: number
}

type FlexibleSet = {
  duration?: string
  notes?: string
  reps?: number | null
  rpe?: number | null
  setNumber?: number
  timeSeconds?: number | null
  weightKg?: number | null
}

type FlexibleExercise = {
  exerciseId?: string | null
  exerciseName?: string
  muscleGroup?: string
  sets?: FlexibleSet[]
  targetDuration?: string
  targetReps?: string
  targetSets?: number
}

type FlexibleSession = WorkoutSession & {
  exercises?: FlexibleExercise[]
}

export function getWorkoutSessions(): WorkoutSession[] {
  if (typeof window === 'undefined') {
    return []
  }

  const sessions = safeGetJSON(WORKOUT_SESSIONS_KEY, [])
  return Array.isArray(sessions) ? sessions.filter(isSessionLike) : []
}

export function saveWorkoutSessions(sessions: WorkoutSession[]) {
  safeSetJSON(WORKOUT_SESSIONS_KEY, Array.isArray(sessions) ? sessions : [])
}

export function getThisWeekSessions(sessions: WorkoutSession[], date = new Date()) {
  const start = getStartOfWeek(date)
  const end = new Date(start)
  end.setDate(start.getDate() + 7)
  const startDay = toDateKey(start)
  const endDay = toDateKey(end)
  return sessions.filter((session) => {
    const day = getSessionDay(session)
    return day >= startDay && day < endDay
  })
}

export function getWeeklyCompletion(
  sessions: WorkoutSession[],
  date = new Date(),
  { includeStandalone = false } = {},
): WeeklyCompletionPoint[] {
  const start = getStartOfWeek(date)
  const completedDates = new Set(
    getThisWeekSessions(sessions, date)
      .filter(isWorkoutCompleted)
      .filter((session) => includeStandalone || session.sessionType !== 'standalone')
      .map(getSessionDay),
  )

  // Weeks start on Monday here, so the index is offset from the week start
  // rather than read off the Date, which would put Sunday first.
  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start)
    current.setDate(start.getDate() + index)

    return {
      completed: completedDates.has(toDateKey(current)) ? 1 : 0,
      dayIndex: index + 1,
    }
  })
}

export function getLatestWorkoutSession(sessions: WorkoutSession[]) {
  return [...sessions].filter(isWorkoutCompleted).sort(
    (a, b) => getSessionDate(b).getTime() - getSessionDate(a).getTime(),
  )[0] ?? null
}

export function getCurrentWorkoutStreak(sessions: WorkoutSession[]) {
  const completedDates = new Set(
    sessions.filter(isWorkoutCompleted).map((session) => session.date),
  )

  let streak = 0
  const cursor = new Date()

  while (completedDates.has(toDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }

  return streak
}

export function isWorkoutCompleted(session: WorkoutSession) {
  return (
    session.completed === true ||
    getSessionExercises(session).some((exercise) =>
      getExerciseSets(exercise).some(isCompletedSet),
    )
  )
}

export function isCompletedSet(set: FlexibleSet) {
  return toNumber(set.reps) > 0 || toNumber(set.timeSeconds) > 0
}

export function createDemoSessions(workoutPlan: WorkoutDay[]) {
  const start = getStartOfWeek(new Date())
  const trainingDays = [...workoutPlan]
    .filter(
      (workout) =>
        !isRestDay(workout) &&
        Array.isArray(workout?.exercises) &&
        workout.exercises.length > 0,
    )
    .sort((left, right) => left.day - right.day)
    .slice(0, 3)

  if (trainingDays.length === 0) {
    return []
  }

  const currentWeek = trainingDays
    .map((workout, index) =>
      makeDemoSession(
        workout,
        addDays(start, clampDayOffset(workout.day, index)),
        1,
      ),
    )
    .sort((left, right) => getSessionDate(right).getTime() - getSessionDate(left).getTime())
  const previousWeek = makeDemoSession(trainingDays[0], addDays(start, -7), 0)

  return [...currentWeek, previousWeek]
}

export function addDemoSessions(workoutPlan: WorkoutDay[]) {
  const sessions = getWorkoutSessions()
  const demoSessions = createDemoSessions(workoutPlan)
  const existingWithoutDemo = sessions.filter(
    (session) => !isGeneratedDemoSession(session),
  )
  const nextSessions = [...demoSessions, ...existingWithoutDemo]
  saveWorkoutSessions(nextSessions)
  return nextSessions
}

function isSessionLike(session: unknown): session is WorkoutSession {
  return Boolean(
    session &&
      typeof session === 'object' &&
      'date' in session &&
      'workoutName' in session &&
      'exercises' in session,
  )
}

function getSessionExercises(session: WorkoutSession): FlexibleExercise[] {
  const exercises = (session as FlexibleSession).exercises
  return Array.isArray(exercises) ? exercises : []
}

function getExerciseSets(exercise: FlexibleExercise): FlexibleSet[] {
  return Array.isArray(exercise?.sets) ? exercise.sets.filter(Boolean) : []
}

/** Use the local training day recorded at the start, including overnight sessions. */
export function getSessionDay(session: WorkoutSession) {
  if (typeof session.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(session.date)) {
    return session.date
  }
  return toLocalIsoDate(getSessionDate(session))
}

export function getSessionDate(session: WorkoutSession) {
  const trainingDay = /^\d{4}-\d{2}-\d{2}$/.test(session.date) ? `${session.date}T00:00:00` : session.date
  const timestamp = session.finishedAt || session.startedAt || trainingDay
  const date = new Date(timestamp)

  if (Number.isNaN(date.getTime())) {
    return new Date(trainingDay)
  }

  return date
}

function getStartOfWeek(date: Date) {
  const start = new Date(date)
  const day = start.getDay()
  const diff = day === 0 ? -6 : 1 - day
  start.setDate(start.getDate() + diff)
  start.setHours(0, 0, 0, 0)

  return start
}

/**
 * A day key that matches how sessions are actually dated.
 *
 * `toISOString()` is UTC. Sessions are stamped with `toLocalIsoDate`, so east
 * of Greenwich the two disagree: local midnight Monday is Sunday 17:00 UTC in
 * UTC+7, which shifted every cell of the week strip one day forward - a
 * Monday workout appeared under Tuesday, and a Sunday one fell off the end of
 * the strip and showed nowhere at all. The streak had the same fault in the
 * small hours, when the UTC date is still yesterday's.
 */
function toDateKey(date: Date) {
  return toLocalIsoDate(date)
}

function toNumber(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === '') {
    return 0
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(date.getDate() + days)
  return next
}

function makeDemoSession(
  workout: WorkoutDay,
  date: Date,
  progressionStep: number,
): WorkoutSession {
  const startedAt = new Date(date)
  startedAt.setHours(18, 0, 0, 0)
  const finishedAt = new Date(startedAt)
  finishedAt.setMinutes(startedAt.getMinutes() + 52)

  return {
    completed: true,
    date: toDateKey(date),
    exercises: getDemoExercises(workout)
      .map((exercise) => makeDemoExercise(exercise, progressionStep)),
    finishedAt: finishedAt.toISOString(),
    id: `demo-${workout.day}-${toDateKey(date)}`,
    startedAt: startedAt.toISOString(),
    workoutDayId: workout.day,
    workoutName: workout.name,
  }
}

function getDemoExercises(workout: WorkoutDay): Exercise[] {
  const selected = workout.exercises.slice(0, 4)
  const timedExercise = workout.exercises.find((exercise) => exercise.duration)
  if (!timedExercise || selected.some((exercise) => exercise.id === timedExercise.id)) {
    return selected
  }

  return selected.length < 4
    ? [...selected, timedExercise]
    : [...selected.slice(0, 3), timedExercise]
}

function makeDemoExercise(
  exercise: Exercise,
  progressionStep: number,
): WorkoutSession['exercises'][number] {
  const targetSets = Math.max(1, Math.round(exercise.sets || 1))
  const durationSeconds = getDemoDurationSeconds(exercise.duration)
  const targetReps = getDemoRepTarget(exercise.repRange)
  const weightKg = getDemoWeightKg(exercise, progressionStep)

  return {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    muscleGroup: exercise.muscleGroup,
    sets: Array.from({ length: targetSets }, (_, index) => ({
      notes: '',
      reps:
        durationSeconds === null
          ? Math.max(1, targetReps + progressionStep - Math.min(index, 2))
          : null,
      rpe: Math.min(9, 7.5 + progressionStep * 0.5 + index * 0.25),
      setNumber: index + 1,
      timeSeconds:
        durationSeconds === null
          ? null
          : Math.max(1, durationSeconds + progressionStep * 5 - index * 2),
      weightKg,
    })),
    targetDuration: exercise.duration,
    targetReps: exercise.repRange ?? '',
    targetSets,
  }
}

function getDemoRepTarget(repRange?: string): number {
  const values = String(repRange ?? '').match(/\d+(?:\.\d+)?/g)?.map(Number) ?? []
  return Math.max(1, Math.round(values[0] ?? 8))
}

function getDemoDurationSeconds(duration?: string): number | null {
  if (!duration) {
    return null
  }

  const normalized = duration.toLowerCase()
  const value = Number(normalized.match(/\d+(?:\.\d+)?/)?.[0])
  if (!Number.isFinite(value) || value <= 0) {
    return 60
  }

  return Math.round(/min|minute|hour/.test(normalized) ? value * 60 : value)
}

function getDemoWeightKg(exercise: Exercise, progressionStep: number): number {
  const equipment = exercise.equipment.toLowerCase()
  if (equipment.includes('barbell')) {
    return 40 + progressionStep * 2.5
  }
  if (equipment.includes('dumbbell')) {
    return 12 + progressionStep * 2
  }
  if (equipment.includes('backpack') || equipment.includes('weighted')) {
    return 5 + progressionStep * 2.5
  }
  return 0
}

function clampDayOffset(dayNumber: number, fallbackIndex: number): number {
  return Number.isFinite(dayNumber)
    ? Math.max(0, Math.min(Math.round(dayNumber) - 1, 6))
    : fallbackIndex
}

function isGeneratedDemoSession(session: WorkoutSession): boolean {
  return /^demo-\d+-\d{4}-\d{2}-\d{2}$/.test(session.id)
}

import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Dumbbell,
  Flag,
  Flame,
  Info,
  Layers,
  ListChecks,
  Play,
  Repeat,
  ShieldAlert,
  SkipForward,
  Square,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ExerciseDetailModal } from '../components/ExerciseDetailModal'
import { LiveExerciseImage } from '../components/LiveExerciseImage'
import { LiveWorkoutHeader } from '../components/LiveWorkoutHeader'
import { OptionalSetLog, type OptionalSetLogValues } from '../components/OptionalSetLog'
import { ExerciseSwapSheet } from '../components/ExerciseSwapSheet'
import { GuidedWorkoutPlayer } from '../components/GuidedWorkoutPlayer'
import { useGuidedSession } from '../hooks/useGuidedSession'
import { useLiveTimer } from '../hooks/useLiveTimer'
import { useLocalToday } from '../hooks/useLocalToday'
import { LiveRoundStats } from '../components/LiveRoundStats'
import { LiveSetTable } from '../components/LiveSetTable'
import { RemainingExercises } from '../components/RemainingExercises'
import { ActiveWorkoutBanner } from '../components/ActiveWorkoutBanner'
import { StartWorkoutConflictDialog } from '../components/StartWorkoutConflictDialog'
import { UnfinishedWorkoutPrompt } from '../components/UnfinishedWorkoutPrompt'
import { WorkoutFinishSummary } from '../components/WorkoutFinishSummary'
import { WorkoutPlanPicker } from '../components/WorkoutPlanPicker'
import type { WorkoutSession } from '../data/workoutSessions'
import type { GuidedWorkout } from '../data/guidedWorkouts'
import type { LibraryExercise } from '../data/exerciseLibrary'
import type { TrainingLocation, WorkoutDay } from '../data/workoutPlan'
import {
  addSetToActiveExercise,
  clearActiveWorkoutSession,
  completeActiveWorkoutSession,
  countRemainingExercises,
  createActiveWorkoutSession,
  getActiveWorkoutSession,
  getCurrentExercise,
  getDoneSetsCount,
  getNextUnfinishedSet,
  getTotalPlannedSets,
  getWorkoutElapsedSeconds,
  isDoneSet,
  saveActiveWorkoutSession,
  swapActiveExercise,
  updateActiveSet,
  type ActiveExercise,
  type ActiveExerciseVariant,
  type ActiveSet,
  type ActiveWorkoutSession,
} from '../utils/liveWorkoutUtils'
import { getAvailableGuidedWorkouts } from '../utils/guidedWorkoutCatalog'
import {
  filterGuidedWorkouts,
  getGuidedWorkoutMinutes,
  getGuidedWorkoutSummary,
  guidedLevelKeys,
  resolveGuidedStepExercise,
  translateGuidedText,
} from '../utils/guidedWorkoutUtils'
import { getLibrarySwapOptions } from '../utils/exerciseSwapOptions'
import {
  getExerciseTarget,
  parseDurationTarget,
} from '../utils/exerciseLoggingUtils'
import { getNutritionGuidance } from '../utils/postWorkoutNutrition'
import {
  findLibraryExerciseForWorkout,
  getEffectiveExerciseLibrary,
  getWorkoutDisplaySettings,
  getWorkoutForDate,
} from '../utils/settingsUtils'
import type { WorkoutDisplaySettings } from '../utils/mediaUtils'
import { useAuth } from '../context/AuthContext'
import { t as translateText, useLanguage, useT } from '../i18n'
import * as workoutService from '../services/workoutService'
import type { PageId } from '../types/navigation'
import type { StandaloneWorkout } from '../types/workoutProgram'
import {
  getActiveWorkoutProgram,
  isRestDay,
  type ActiveWorkoutProgram,
} from '../utils/activeWorkoutProgram'
import {
  getDefaultVariantIds,
  getExerciseSlotKey,
  resolveWorkoutDefinition,
  type WorkoutExerciseSelections,
} from '../utils/workoutSelectionUtils'
import { getProgramsForLocation } from '../utils/workoutProgramLibrary'
import { getScheduledWeekDays, getScheduleDayLabel, weeksSinceStart } from '../utils/workoutSchedule'

interface TodayWorkoutProps {
  onNavigate: (page: PageId) => void
}

type Screen = 'prompt' | 'intro' | 'active' | 'finished'

/**
 * The workout whose unfinished-workout screen has already been stepped past.
 *
 * Switching tabs unmounts this page, so without this the wall came back on
 * every return to Workout - which is the same nag the Browse button exists to
 * answer. Deliberately module-level rather than stored: it is a fact about
 * this visit, and a fresh launch should say "you left something unfinished"
 * again. Keyed on the session id so a *different* unfinished workout still
 * gets its own prompt.
 */
let browsedPastSessionId: string | null = null

export function TodayWorkout({ onNavigate }: TodayWorkoutProps) {
  const { user } = useAuth()
  const { language, t } = useLanguage()
  // Cardio runs on the guided player rather than the set-by-set screen below,
  // so it keeps its own session alongside the lifting one.
  const guided = useGuidedSession()
  const [activeProgram, setActiveProgram] = useState(() => getActiveWorkoutProgram())
  const [location, setLocation] = useState<TrainingLocation>(
    () => getWorkoutDisplaySettings().trainingLocation ?? 'home',
  )
  const today = useLocalToday()
  const weekDays = useMemo(
    () => getScheduledWeekDays(activeProgram, today),
    [activeProgram, today],
  )
  const todayWorkout = useMemo(
    () => getWorkoutForDate(today, activeProgram.days, activeProgram) as WorkoutDay,
    [activeProgram, today],
  )
  const exerciseLibrary = useMemo(
    () => getEffectiveExerciseLibrary() as LibraryExercise[],
    [],
  )
  const displaySettings = useMemo(
    () => getWorkoutDisplaySettings() as WorkoutDisplaySettings,
    [],
  )
  // Keyed on the language too: the guidance text is built in whichever one
  // is active, so a switch mid-session has to rebuild it.
  const nutrition = useMemo(
    () => getNutritionGuidance(activeProgram.coaching),
    // The language is a real dependency: these helpers read it from the
    // i18n store rather than taking it as an argument, so the linter
    // cannot see it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProgram, language],
  )
  // Auto-derived from the install date so no week picker is needed on screen.
  const programWeek = getCurrentProgramWeek(activeProgram, today)

  const [session, setSession] = useState<ActiveWorkoutSession | null>(() =>
    getActiveWorkoutSession(),
  )
  const [screen, setScreen] = useState<Screen>(() => {
    const existing = getActiveWorkoutSession()
    if (!existing || existing.completed) {
      return 'intro'
    }

    return existing.id === browsedPastSessionId ? 'intro' : 'prompt'
  })
  const [dayOverride, setDayOverride] = useState<{ date: Date; day: WorkoutDay } | null>(null)
  const selectedDay = dayOverride?.date === today ? dayOverride.day : todayWorkout
  const [finishedSession, setFinishedSession] = useState<WorkoutSession | null>(null)
  const [finishError, setFinishError] = useState<string | null>(null)
  const [restRequest, setRestRequest] = useState<{ seconds: number } | null>(null)
  const [nowTs, setNowTs] = useState(() => Date.now())
  // The workout waiting on the answer to "start this one instead?". Held
  // rather than started so the question can still be answered with "no".
  const [pendingStart, setPendingStart] = useState<ActiveWorkoutSession | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const nextSet = useMemo(() => session && getNextUnfinishedSet(session), [session])

  // Keep the elapsed time ticking while training.
  useEffect(() => {
    if (screen !== 'active') {
      return undefined
    }

    // Once a second, because the header clock counts seconds.
    const intervalId = window.setInterval(() => setNowTs(Date.now()), 1000)
    return () => window.clearInterval(intervalId)
  }, [screen])

  function commit(next: ActiveWorkoutSession) {
    setSession(next)
    saveActiveWorkoutSession(next)
  }

  function beginWorkout(fresh: ActiveWorkoutSession) {
    const existing = getActiveWorkoutSession()
    if (existing && !existing.completed) {
      // Only one workout runs at a time, so this one would end the other.
      // Bouncing silently back to the unfinished-workout screen looked like
      // the press had failed; ask instead, and let the sets already logged be
      // kept or thrown away on purpose.
      setSession(existing)
      setStartError(null)
      setPendingStart(fresh)
      return
    }

    startFresh(fresh)
  }

  function startFresh(fresh: ActiveWorkoutSession) {
    saveActiveWorkoutSession(fresh)
    setSession(fresh)
    setPendingStart(null)
    setStartError(null)
    setRestRequest(null)
    setNowTs(Date.now())
    setScreen('active')
  }

  /**
   * Throws the active workout away, after naming what goes with it. Shared by
   * the unfinished-workout screen and the paused banner so both ask the same
   * question and neither can delete a workout on a single tap.
   */
  function discardSession(target: ActiveWorkoutSession): boolean {
    const doneSets = getDoneSetsCount(target)
    const confirmed = window.confirm(
      doneSets > 0
        ? t('workout.discardConfirm', { count: doneSets })
        : t('workout.discardConfirmEmpty'),
    )
    if (!confirmed) {
      return false
    }

    clearActiveWorkoutSession()
    setSession(null)
    setScreen('intro')
    return true
  }

  /** Answers the conflict dialog: keep the sets already done, then start. */
  function saveAndStartPending() {
    if (!session || !pendingStart) {
      return
    }

    const { saved, session: finished } = completeActiveWorkoutSession(session)
    if (!saved) {
      // History is full. The workout is still on the device, so the new one
      // deliberately does not start - that would trade one for the other,
      // which is exactly what the user asked to avoid.
      setStartError(t('workout.saveFailed'))
      return
    }

    void workoutService.saveWorkoutSession(user, finished).catch(() => undefined)
    startFresh(pendingStart)
  }

  /** Answers the conflict dialog: bin the unfinished workout, then start. */
  function discardAndStartPending() {
    if (!pendingStart) {
      return
    }

    clearActiveWorkoutSession()
    startFresh(pendingStart)
  }

  function startScheduledWorkout(day: WorkoutDay) {
    beginWorkout(
      createActiveWorkoutSession(day, {
        programId: activeProgram.programId,
        programVersion: activeProgram.programVersion,
        programWeek,
        progressionMode: getProgramWeekProgressionMode(activeProgram, programWeek),
        workoutGuidance: getProgramWeekGuidance(activeProgram, programWeek),
      }),
    )
  }

  function startStandaloneWorkout(workout: StandaloneWorkout) {
    beginWorkout(
      createActiveWorkoutSession(workout, {
        sessionType: 'standalone',
        standaloneWorkoutId: workout.id,
        programId: activeProgram.programId,
        programVersion: activeProgram.programVersion,
        programWeek,
        progressionMode: workout.progressionMode ?? 'standard',
        workoutGuidance: workout.rules ?? [],
      }),
    )
  }

  /**
   * Marks the current set as done and moves on. `log` may be all-nulls: the set
   * still counts as done, because logging numbers is optional.
   */
  function advance(log: OptionalSetLogValues) {
    if (!session) {
      return
    }

    const exerciseIndex = session.currentExerciseIndex
    const setIndex = session.currentSetIndex
    const exercise = session.exercises[exerciseIndex]
    if (!exercise) {
      return
    }

    const updated = updateActiveSet(session, exerciseIndex, setIndex, {
      reps: log.reps,
      timeSeconds: log.timeSeconds,
      weightKg: log.weightKg,
      completedAt: exercise.sets[setIndex]?.completedAt ?? new Date().toISOString(),
    })

    if (!nextSet) {
      finishWorkout(updated)
      return
    }

    commit({ ...updated, ...nextSet })
    if (!isDoneSet(exercise.sets[setIndex])) {
      setRestRequest({ seconds: exercise.restSeconds })
    }
  }

  /** Add one unplanned set to the exercise on screen. */
  function addSet() {
    if (!session) {
      return
    }

    commit(addSetToActiveExercise(session, session.currentExerciseIndex))
  }

  /** Jump to any set of the current exercise, without marking anything done. */
  function goToSet(setIndex: number) {
    if (!session) {
      return
    }

    const exercise = session.exercises[session.currentExerciseIndex]
    if (!exercise) {
      return
    }

    commit({
      ...session,
      currentSetIndex: Math.min(Math.max(setIndex, 0), exercise.sets.length - 1),
    })
  }

  /** Swap the movement in the current slot for one of its alternatives. */
  function swapExercise(variant: ActiveExerciseVariant) {
    if (!session) {
      return
    }

    commit(swapActiveExercise(session, session.currentExerciseIndex, variant))
  }

  /** Jump to an exercise without marking anything done. */
  function goToExercise(index: number) {
    if (!session) {
      return
    }

    const bounded = Math.min(Math.max(index, 0), session.exercises.length - 1)
    commit({
      ...session,
      currentExerciseIndex: bounded,
      currentSetIndex: resumeSetIndex(session.exercises[bounded]),
    })
  }

  /** One step backwards, across the exercise boundary when needed. */
  function goBack() {
    if (!session) {
      return
    }

    if (session.currentSetIndex > 0) {
      commit({ ...session, currentSetIndex: session.currentSetIndex - 1 })
      return
    }

    const previousIndex = session.currentExerciseIndex - 1
    const previous = session.exercises[previousIndex]
    if (!previous) {
      return
    }

    commit({
      ...session,
      currentExerciseIndex: previousIndex,
      currentSetIndex: Math.max(0, previous.sets.length - 1),
    })
  }

  function finishWorkout(target: ActiveWorkoutSession | null = session) {
    if (!target) {
      return
    }

    const { saved, session: finished } = completeActiveWorkoutSession(target)

    if (!saved) {
      // History could not be written, so the active workout is deliberately
      // still on screen and still saved. Losing it silently would be worse.
      commit(target)
      setFinishError(t('workout.saveFailed'))
      return
    }

    setFinishError(null)
    // Local save already happened above; push to the cloud in the background.
    void workoutService.saveWorkoutSession(user, finished).catch(() => undefined)
    setFinishedSession(finished)
    setSession(null)
    setScreen('finished')
  }

  if (guided.active) {
    return (
      <GuidedWorkoutPlayer
        key={guided.active.id}
        onComplete={guided.complete}
        onExit={guided.exit}
        onSettingsChange={guided.updateSettings}
        settings={guided.settings}
        workout={guided.active}
      />
    )
  }

  if (screen === 'finished' && finishedSession) {
    return (
      <section className="workout-page">
        <WorkoutFinishSummary
          nutrition={nutrition}
          onDone={() => {
            setFinishedSession(null)
            setDayOverride(null)
            setScreen('intro')
          }}
          session={finishedSession}
        />
      </section>
    )
  }

  if (screen === 'prompt' && session) {
    return (
      <section className="workout-page">
        <UnfinishedWorkoutPrompt
          onContinue={() => {
            setNowTs(Date.now())
            setScreen('active')
          }}
          // Sits next to "Continue" and cannot be undone, so it names what
          // is about to be thrown away before doing it.
          onDiscard={() => discardSession(session)}
          // Leaves the workout exactly where it is and shows the rest of the
          // tab. The banner on that screen is what leads back to it.
          onBrowse={() => {
            browsedPastSessionId = session.id
            setScreen('intro')
          }}
          session={session}
        />
      </section>
    )
  }

  if (screen === 'active' && session) {
    return (
      <LiveWorkoutScreen
        displaySettings={displaySettings}
        exerciseLibrary={exerciseLibrary}
        finishError={finishError}
        finishAfterSet={!nextSet}
        nowTs={nowTs}
        onAddSet={addSet}
        onAdvance={advance}
        onBack={goBack}
        // Leaving the training screen is not the same as ending the workout:
        // the session stays saved and the prompt screen offers it straight
        // back, with the app's own nav visible again behind it.
        onExit={() => setScreen('prompt')}
        onFinish={() => finishWorkout()}
        onGoToExercise={goToExercise}
        onGoToSet={goToSet}
        onSwapExercise={swapExercise}
        restRequest={restRequest}
        session={session}
      />
    )
  }

  return (
    <>
      <PreWorkoutScreen
        activeProgram={activeProgram}
        weekDays={weekDays}
        location={location}
        onProgramChanged={(nextLocation) => {
          const next = getActiveWorkoutProgram()
          setActiveProgram(next)
          setLocation(nextLocation)
          setDayOverride(null)
        }}
        onDiscardPaused={() => session && discardSession(session)}
        onNavigate={onNavigate}
        onResumePaused={() => {
          setNowTs(Date.now())
          setScreen('active')
        }}
        onSelectDay={(day) => setDayOverride({ date: today, day })}
        onStart={startScheduledWorkout}
        onStartCardio={guided.start}
        onStartStandalone={startStandaloneWorkout}
        pausedSession={session}
        programWeek={programWeek}
        selectedDay={selectedDay}
      />
      {pendingStart && session ? (
        <StartWorkoutConflictDialog
          current={session}
          error={startError}
          nextName={pendingStart.workoutName ?? t('unfinished.workoutFallback')}
          onCancel={() => {
            setPendingStart(null)
            setStartError(null)
          }}
          onDiscardAndStart={discardAndStartPending}
          onSaveAndStart={saveAndStartPending}
        />
      ) : null}
    </>
  )
}

// ---------------------------------------------------------------------------
// Pre-workout screen
// ---------------------------------------------------------------------------

/** Which kind of training the card is showing: lifting, or a timed cardio session. */
type TrainingMode = 'workout' | 'cardio'

interface PreWorkoutScreenProps {
  activeProgram: ActiveWorkoutProgram
  weekDays: WorkoutDay[]
  location: TrainingLocation
  onProgramChanged: (location: TrainingLocation) => void
  onDiscardPaused: () => void
  onNavigate: (page: PageId) => void
  onResumePaused: () => void
  onSelectDay: (day: WorkoutDay) => void
  onStart: (workout: WorkoutDay) => void
  onStartCardio: (workout: GuidedWorkout) => void
  onStartStandalone: (workout: StandaloneWorkout) => void
  /** A workout left running while this screen is browsed, if there is one. */
  pausedSession: ActiveWorkoutSession | null
  programWeek: number | null
  selectedDay: WorkoutDay
}

function PreWorkoutScreen({
  activeProgram,
  weekDays,
  location,
  onProgramChanged,
  onDiscardPaused,
  onNavigate,
  onResumePaused,
  onSelectDay,
  onStart,
  onStartCardio,
  onStartStandalone,
  pausedSession,
  programWeek,
  selectedDay,
}: PreWorkoutScreenProps) {
  const t = useT()
  const [showPicker, setShowPicker] = useState(false)
  const pickerToggleRef = useRef<HTMLButtonElement>(null)
  const [mode, setMode] = useState<TrainingMode>('workout')
  const hasSelectedPlan = activeProgram.source === 'custom' || getProgramsForLocation(location).some(
    (program) => program.id === activeProgram.programId && program.version === activeProgram.programVersion,
  )

  function chooseMode(next: TrainingMode) {
    setMode(next)
    // The picker below the card lists days in one mode and sessions in the
    // other, so an open one would be showing the wrong list.
    setShowPicker(false)
  }

  // Read once at mount, the way the Guided Workouts screen reads them: a
  // session the user built themselves is still a cardio session and it leads,
  // and one they removed is not offered here either.
  const cardioSessions = useMemo(
    () => filterGuidedWorkouts(getAvailableGuidedWorkouts(), 'cardio'),
    [],
  )
  const [cardioId, setCardioId] = useState(() => cardioSessions[0]?.id ?? '')
  const cardio =
    cardioSessions.find((session) => session.id === cardioId) ?? cardioSessions[0] ?? null
  const cardioSummary = useMemo(
    () => (cardio ? getGuidedWorkoutSummary(cardio) : null),
    [cardio],
  )

  // Per-slot variant picking is gone: the program's own defaults are applied
  // for the chosen location. Swapping an exercise is a Weekly Plan concern.
  const resolvedDay = resolveWorkoutDefinition(selectedDay, {
    location,
    programWeek,
    progressionPhases: activeProgram.progressionPhases,
    selections: createDefaultSelections(selectedDay, location),
  })
  const exercises = hasSelectedPlan ? resolvedDay.exercises : []
  const hasExercises = exercises.length > 0
  const scheduledRest = !hasExercises && isRestDay(selectedDay)
  const phase = activeProgram.progressionPhases.find((item) =>
    programWeek ? item.weeks.includes(programWeek) : false,
  )
  const easyWeek = phase?.setVolumeMultiplier !== undefined && phase.setVolumeMultiplier < 1
  const hasOtherWorkouts = mode === 'workout'
    ? hasSelectedPlan && weekDays.length + activeProgram.standaloneWorkouts.length > 1
    : cardioSessions.length > 1

  const totalSets = exercises.reduce(
    (total, exercise) => total + Math.max(1, Number(exercise.sets) || 1),
    0,
  )

  return (
    <section className="workout-page workout-page--intro">
      <header className="home-greeting">
        <h1>{t('workout.todaysWorkout')}</h1>
      </header>

      {pausedSession ? (
        <ActiveWorkoutBanner
          onDiscard={onDiscardPaused}
          onResume={onResumePaused}
          session={pausedSession}
        />
      ) : null}

      <WorkoutPlanPicker activeProgram={activeProgram} location={location} paused={Boolean(pausedSession)}
        onChanged={(nextLocation) => {
          setShowPicker(false)
          onProgramChanged(nextLocation)
        }} />

      <article className="today-card">
        {/* Lifting and cardio are the two things this screen starts, so the
            choice sits above everything the card says rather than beside a
            second button somewhere else on the page. */}
        <div className="mode-toggle" role="group" aria-label={t('workout.modeAria')}>
          <button
            aria-pressed={mode === 'workout'}
            className={mode === 'workout' ? 'is-active' : ''}
            onClick={() => chooseMode('workout')}
            type="button"
          >
            <Dumbbell size={16} strokeWidth={2.4} aria-hidden="true" />
            {t('workout.modeWorkout')}
          </button>
          <button
            aria-pressed={mode === 'cardio'}
            className={mode === 'cardio' ? 'is-active' : ''}
            onClick={() => chooseMode('cardio')}
            type="button"
          >
            <Flame size={16} strokeWidth={2.4} aria-hidden="true" />
            {t('workout.modeCardio')}
          </button>
        </div>

        {mode === 'workout' && hasSelectedPlan ? (
          <>
            <div className="today-card__head">
              <div>
                <p className="today-card__context">
                  {getScheduleDayLabel(selectedDay.day, activeProgram.cycleWeeks)}
                  {programWeek && activeProgram.durationWeeks && (
                    <> · {t('workout.weekOf', { week: programWeek, total: activeProgram.durationWeeks })}</>
                  )}
                  {phase && !easyWeek && <> · {phase.name}</>}
                </p>
                <h2>{selectedDay.name}</h2>
                {!scheduledRest && <p className="today-card__pills">
                  <span>
                    <ListChecks size={13} strokeWidth={2.4} aria-hidden="true" />
                    {t('workout.exerciseCount', { count: exercises.length })}
                  </span>
                  <span>
                    <Layers size={13} strokeWidth={2.4} aria-hidden="true" />
                    {t('review.volume.sets', { count: totalSets })}
                  </span>
                  <span>
                    <Clock3 size={13} strokeWidth={2.4} aria-hidden="true" />
                    {selectedDay.estimatedTime}
                  </span>
                </p>}
              </div>
            </div>

            {easyWeek && phase ? (
              <p className="today-intro__notice">
                <ShieldAlert size={15} strokeWidth={2.4} aria-hidden="true" />
                {t('workout.easyWeekNotice', { phase: phase.name })}
              </p>
            ) : null}

            {hasExercises ? (
              <button
                className="workout-primary-button workout-primary-button--large"
                onClick={() => onStart(resolvedDay)}
                type="button"
              >
                <Play size={21} strokeWidth={2.4} aria-hidden="true" />
                {t('workout.start')}
              </button>
            ) : null}
          </>
        ) : mode === 'cardio' && cardio && cardioSummary ? (
          <>
            <div className="today-card__head">
              <div>
                <p className="today-card__context">{t(guidedLevelKeys[cardio.level])}</p>
                <h2>{translateGuidedText(cardio.name)}</h2>
                <p className="today-card__pills">
                  <span>
                    <ListChecks size={13} strokeWidth={2.4} aria-hidden="true" />
                    {t('guided.moveCount', { count: cardioSummary.exerciseCount })}
                  </span>
                  <span>
                    <Layers size={13} strokeWidth={2.4} aria-hidden="true" />
                    {t('guided.roundCount', { count: cardioSummary.rounds })}
                  </span>
                  <span>
                    <Clock3 size={13} strokeWidth={2.4} aria-hidden="true" />
                    {t('guided.minutes', {
                      count: getGuidedWorkoutMinutes(cardioSummary.totalSeconds),
                    })}
                  </span>
                  {cardioSummary.lowImpact ? <span>{t('guided.lowImpact')}</span> : null}
                </p>
              </div>
            </div>

            <p className="today-card__copy">{translateGuidedText(cardio.description)}</p>

            <button
              className="workout-primary-button workout-primary-button--large"
              onClick={() => onStartCardio(cardio)}
              type="button"
            >
              <Play size={21} strokeWidth={2.4} aria-hidden="true" />
              {t('workout.start')}
            </button>
          </>
        ) : null}
        {hasOtherWorkouts && (
          <button
            aria-expanded={showPicker}
            aria-controls={showPicker ? 'today-workout-options' : undefined}
            className="today-picker__toggle"
            onClick={() => setShowPicker((open) => !open)}
            ref={pickerToggleRef}
            type="button"
          >
            {mode === 'workout'
              ? t(showPicker ? 'workout.hideOtherDays' : 'workout.showOtherDays')
              : t(showPicker ? 'workout.hideOtherSessions' : 'workout.showOtherSessions')}
            <ChevronDown size={16} aria-hidden="true" />
          </button>
        )}

        {showPicker && hasOtherWorkouts ? (
          mode === 'workout' ? (
            <div
              id="today-workout-options"
              className="today-picker"
              role="group"
              aria-label={t('workout.chooseWorkout')}
            >
              {weekDays.map((day) => (
                <button
                  aria-pressed={day.day === selectedDay.day}
                  className={`today-picker__day${
                    day.day === selectedDay.day ? ' today-picker__day--active' : ''
                  }`}
                  key={day.day}
                  onClick={() => {
                    onSelectDay(day)
                    setShowPicker(false)
                    pickerToggleRef.current?.focus()
                  }}
                  type="button"
                >
                  <strong>{day.name}</strong>
                  <small>{getScheduleDayLabel(day.day, activeProgram.cycleWeeks)} · {day.estimatedTime}</small>
                </button>
              ))}

              {activeProgram.standaloneWorkouts.map((workout) => (
                <button
                  className="today-picker__day today-picker__day--extra"
                  key={workout.id}
                  onClick={() => onStartStandalone(resolveStandalone(workout, location))}
                  type="button"
                >
                  <strong>{workout.name}</strong>
                  <small>{t('workout.extraStartsNow')}</small>
                </button>
              ))}
            </div>
          ) : (
            <div
              id="today-workout-options"
              className="today-picker"
              role="group"
              aria-label={t('workout.chooseSession')}
            >
              {cardioSessions.map((session) => (
                <button
                  aria-pressed={session.id === cardio?.id}
                  className={`today-picker__day${
                    session.id === cardio?.id ? ' today-picker__day--active' : ''
                  }`}
                  key={session.id}
                  onClick={() => {
                    setCardioId(session.id)
                    setShowPicker(false)
                    pickerToggleRef.current?.focus()
                  }}
                  type="button"
                >
                  <strong>{translateGuidedText(session.name)}</strong>
                  <small>
                    {t('guided.minutes', {
                      count: getGuidedWorkoutMinutes(
                        getGuidedWorkoutSummary(session).totalSeconds,
                      ),
                    })}
                    {' · '}
                    {t(guidedLevelKeys[session.level])}
                  </small>
                </button>
              ))}
            </div>
          )
        ) : null}
      </article>

      {mode === 'workout' ? (
        hasExercises ? (
          <>
            <div className="section-title">
              <h2>{t('workout.exercisesHeading')}</h2>
            </div>

            <ol className="today-exercise-list">
              {exercises.map((exercise, index) => (
                <li key={`${exercise.id}-${index}`}>
                  <span aria-hidden="true">{index + 1}</span>
                  <span>
                    <strong>{exercise.name}</strong>
                    <small>
                      {Math.max(1, Number(exercise.sets) || 1)} ×{' '}
                      {getExerciseTarget(exercise)}
                    </small>
                  </span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <article className="today-empty">
            <p>{hasSelectedPlan ? t(scheduledRest ? 'workout.scheduledRest' : 'workout.emptyDay') : t('workout.noPlanForLocation', {
              location: t(location === 'home' ? 'workout.locationHome' : 'workout.locationGym'),
            })}</p>
            {hasSelectedPlan ? <button
              className="workout-secondary-button"
              onClick={() => onNavigate('weekly-plan')}
              type="button"
            >
              {t('workout.viewWeeklyPlan')}
            </button> : null}
          </article>
        )
      ) : cardio && cardioSummary ? (
        <>
          <div className="section-title">
            <h2>{t('workout.movementsHeading')}</h2>
          </div>

          <ol className="today-exercise-list">
            {cardio.steps.map((step, index) => {
              const exercise = resolveGuidedStepExercise(step)
              if (!exercise) {
                return null
              }

              return (
                <li key={`${exercise.id}-${index}`}>
                  <span aria-hidden="true">{index + 1}</span>
                  <span>
                    <strong>{translateGuidedText(exercise.name)}</strong>
                    <small>
                      {t('workout.stepSeconds', {
                        count: step.seconds ?? cardio.workSeconds,
                      })}
                    </small>
                  </span>
                </li>
              )
            })}
          </ol>
        </>
      ) : (
        <article className="today-empty">
          <p>{t('workout.noCardio')}</p>
          <button
            className="workout-secondary-button"
            onClick={() => onNavigate('guided-workouts')}
            type="button"
          >
            {t('workout.moreGuidedTitle')}
          </button>
        </article>
      )}

      {/* Cardio is only one of the guided categories, so the way through to
          abs, posture and stretching sits under the cardio list rather than
          competing with the card above. */}
      {mode === 'cardio' && cardio ? (
        <button
          className="guided-entry"
          onClick={() => onNavigate('guided-workouts')}
          type="button"
        >
          <span className="guided-entry__icon" aria-hidden="true">
            <Flame size={19} strokeWidth={2.3} />
          </span>
          <span className="guided-entry__text">
            <strong>{t('workout.moreGuidedTitle')}</strong>
            <small>{t('workout.moreGuidedSub')}</small>
          </span>
          <ChevronRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </button>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Live workout screen
// ---------------------------------------------------------------------------

interface LiveWorkoutScreenProps {
  displaySettings: WorkoutDisplaySettings
  exerciseLibrary: LibraryExercise[]
  finishError: string | null
  finishAfterSet: boolean
  nowTs: number
  onAddSet: () => void
  onAdvance: (log: OptionalSetLogValues) => void
  onBack: () => void
  onExit: () => void
  onFinish: () => void
  onGoToExercise: (index: number) => void
  onGoToSet: (setIndex: number) => void
  onSwapExercise: (variant: ActiveExerciseVariant) => void
  restRequest: { seconds: number } | null
  session: ActiveWorkoutSession
}

function LiveWorkoutScreen({
  displaySettings,
  exerciseLibrary,
  finishError,
  finishAfterSet,
  nowTs,
  onAddSet,
  onAdvance,
  onBack,
  onExit,
  onFinish,
  onGoToExercise,
  onGoToSet,
  onSwapExercise,
  restRequest,
  session,
}: LiveWorkoutScreenProps) {
  const t = useT()
  const [listOpen, setListOpen] = useState(false)
  const [swapOpen, setSwapOpen] = useState(false)
  const [showFormGuide, setShowFormGuide] = useState(false)
  const primaryInput = useRef<HTMLInputElement>(null)

  const exercise = getCurrentExercise(session)
  const exerciseIndex = session.currentExerciseIndex
  const setIndex = session.currentSetIndex
  const setKey = `${exerciseIndex}-${exercise?.exerciseId}-${setIndex}`

  // A timed exercise names how long the work lasts ("2 min", "20-40 sec"):
  // the low end of that is the mark the stopwatch chimes on.
  const timed = exercise?.loggingMode === 'duration'
  const goalSeconds = useMemo(() => {
    if (!timed) {
      return null
    }

    return parseDurationTarget(exercise?.targetDuration || exercise?.targetReps)
      .minSeconds
  }, [exercise?.targetDuration, exercise?.targetReps, timed])

  const timer = useLiveTimer({
    setKey,
    goalSeconds,
    restSeconds: exercise?.restSeconds ?? 0,
    timed,
  })

  // The program's own alternatives lead. A slot without them falls back to
  // library matches, so the swap button does not depend on whoever wrote the
  // program having filled in the optional `alternatives` block.
  const slotVariants = exercise?.variants ?? []
  const usesLibraryOptions = slotVariants.length <= 1
  const swapOptions = useMemo(() => {
    if (!exercise) {
      return []
    }

    return usesLibraryOptions
      ? getLibrarySwapOptions(exercise, exerciseLibrary)
      : exercise.variants
    // Keyed on the slot and the movement in it rather than on `exercise`,
    // which is a fresh object after every commit: logging a set does not
    // change what this slot can be swapped for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exerciseIndex, exercise?.exerciseId, exerciseLibrary, usesLibraryOptions])

  const previousRestRequest = useRef(restRequest)
  const { startRest } = timer
  useEffect(() => {
    if (restRequest && restRequest !== previousRestRequest.current) {
      startRest(restRequest.seconds)
    }
    previousRestRequest.current = restRequest
  }, [restRequest, startRest])

  if (!exercise) {
    // Not the training layout: there is nothing to train, so the app's own
    // nav should stay on screen rather than be covered by a full-screen dock.
    return (
      <section className="workout-page workout-page--intro">
        <article className="today-empty">
          <p>{t('workout.emptySession')}</p>
          <button className="workout-primary-button" onClick={onFinish} type="button">
            <Flag size={19} strokeWidth={2.4} aria-hidden="true" />
            {t('live.finish')}
          </button>
        </article>
      </section>
    )
  }

  const totalSets = exercise.sets.length
  const canSwap = swapOptions.length > 1
  const isLastExercise = exerciseIndex >= session.exercises.length - 1
  const atStart = setIndex === 0 && exerciseIndex === 0
  const remainingCount = countRemainingExercises(session.exercises, exerciseIndex)
  const runningSetSeconds =
    timed && timer.mode === 'work' && timer.running && timer.seconds > 0 ? timer.seconds : null
  const formGuideExercise = findLibraryExerciseForWorkout(
    {
      id: exercise.exerciseId,
      name: exercise.exerciseName,
      equipment: exercise.equipment,
      muscleGroup: exercise.muscleGroup,
    },
    exerciseLibrary,
  )

  /**
   * "End" is one small button in a row of four now, so a stray tap must not
   * silently cut the session short. Only asks when there is something left:
   * ending on the last set is the normal way to finish.
   */
  function endWorkout() {
    const left = getTotalPlannedSets(session) - getDoneSetsCount(session)
    if (left > 0) {
      const confirmed = window.confirm(t('workout.endConfirm', { count: left }))
      if (!confirmed) {
        return
      }
    }

    onFinish()
  }

  return (
    <section className="workout-page workout-page--live">
      <LiveWorkoutHeader
        currentExerciseIndex={exerciseIndex}
        doneSets={getDoneSetsCount(session)}
        elapsedSeconds={getWorkoutElapsedSeconds(session, new Date(nowTs))}
        onExit={onExit}
        totalExercises={session.exercises.length}
        totalSets={getTotalPlannedSets(session)}
        workoutName={session.workoutName}
      />

      {/* The only part of the screen that scrolls. Everything needed between
          sets is in the dock below, which never moves. */}
      <div className="live-body">
        {finishError ? (
          <div className="live-finish-error" role="alert">
            <ShieldAlert size={18} strokeWidth={2.4} aria-hidden="true" />
            <span>{finishError}</span>
          </div>
        ) : null}

        <article className="live-exercise">
          <p className="eyebrow">
            {exercise.muscleGroup || t('live.exerciseFallback')}
          </p>
          <h1>{exercise.exerciseName}</h1>
          <p className="live-exercise__target">
            {t('live.setOf', {
              current: Math.min(setIndex + 1, totalSets),
              total: totalSets,
              target: getExerciseTarget(exercise),
            })}
          </p>

          {formGuideExercise && displaySettings.showExerciseImages !== false ? (
            <div className="live-exercise__media">
              <LiveExerciseImage
                exercise={formGuideExercise}
                onOpenFormGuide={() => setShowFormGuide(true)}
              />

              {/* The two things you reach for while looking at the movement:
                  swap it, or read how to do it. Swap lives here rather than in
                  the dock so the movement and its alternatives sit together,
                  stacked in the mockup's order. */}
              <div className="live-side-actions">
                {canSwap ? (
                  <button
                    aria-label={t('live.swapAria')}
                    className="live-side-action"
                    onClick={() => setSwapOpen(true)}
                    type="button"
                  >
                    <Repeat size={19} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                ) : null}
                {formGuideExercise ? (
                  <button
                    aria-label={t('live.formGuideAria')}
                    className="live-side-action"
                    onClick={() => setShowFormGuide(true)}
                    type="button"
                  >
                    <Info size={19} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Same two actions as text, for when the illustration is off. */}
          {!formGuideExercise || displaySettings.showExerciseImages === false ? (
            <div className="live-exercise__links">
              {canSwap ? (
                <button
                  className="live-exercise__guide"
                  onClick={() => setSwapOpen(true)}
                  type="button"
                >
                  <Repeat size={15} strokeWidth={2.4} aria-hidden="true" />
                  {t('live.swapWithCount', { count: swapOptions.length })}
                </button>
              ) : null}
              {formGuideExercise ? (
                <button
                  className="live-exercise__guide"
                  onClick={() => setShowFormGuide(true)}
                  type="button"
                >
                  <BookOpen size={15} strokeWidth={2.4} aria-hidden="true" />
                  {t('live.formGuide')}
                </button>
              ) : null}
            </div>
          ) : null}
        </article>

        <LiveRoundStats
          exercise={exercise}
          onToggleTimer={() => {
            if (runningSetSeconds !== null && primaryInput.current) {
              primaryInput.current.value = String(runningSetSeconds)
            }
            timer.toggle()
          }}
          timer={timer}
        />

        {/* Every set of this exercise, so what you lifted two sets ago is one
            glance away rather than a trip into history. */}
        <LiveSetTable
          currentSetIndex={setIndex}
          exercise={exercise}
          onSelectSet={onGoToSet}
        />

        {/* Ending the workout is deliberate, not something to fumble into
            next to Next set, so it sits down here past the sets. */}
        <button
          aria-label={t('live.endAria')}
          className="live-end-workout"
          onClick={endWorkout}
          type="button"
        >
          <Square size={15} strokeWidth={2.6} aria-hidden="true" />
          {t('live.end')}
        </button>
      </div>

      {/* One dock for every control pressed between sets: the set entry, then
          a single row of back, next, skip and the exercise list. Rest is not
          here - its ring above is its own button. */}
      <div className="live-dock">
        <OptionalSetLog
          formId="live-set-log"
          initialData={seedSetFromPrevious(exercise.sets, setIndex)}
          key={setKey}
          loggingMode={exercise.loggingMode}
          onAddSet={onAddSet}
          onSubmit={(values) => onAdvance({
            ...values,
            timeSeconds: values.timeSeconds ?? runningSetSeconds,
          })}
          primaryInputRef={primaryInput}
        />

        <div className="live-dock__row">
          <button
            aria-label={t('live.backOneSet')}
            className="live-dock__back"
            disabled={atStart}
            onClick={onBack}
            type="button"
          >
            <ArrowLeft size={19} strokeWidth={2.4} aria-hidden="true" />
          </button>

          <button
            className="workout-primary-button"
            form="live-set-log"
            type="submit"
          >
            {finishAfterSet ? (
              <>
                <Flag size={20} strokeWidth={2.4} aria-hidden="true" />
                {t('live.finishWorkout')}
              </>
            ) : (
              <>
                <Check size={20} strokeWidth={2.4} aria-hidden="true" />
                {isDoneSet(exercise.sets[setIndex]) ? t('live.saveSet') : t('live.completeSet')}
              </>
            )}
          </button>

          <button
            aria-label={t('live.skipAria')}
            className="live-tool"
            disabled={isLastExercise}
            onClick={() => onGoToExercise(exerciseIndex + 1)}
            type="button"
          >
            <SkipForward size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>{t('live.skip')}</span>
          </button>

          <button
            aria-label={t('live.listAria', { count: remainingCount })}
            aria-pressed={listOpen}
            className={`live-tool${listOpen ? ' live-tool--on' : ''}`}
            onClick={() => setListOpen((open) => !open)}
            type="button"
          >
            <ListChecks size={17} strokeWidth={2.4} aria-hidden="true" />
            <span>{t('live.list', { count: remainingCount })}</span>
          </button>
        </div>
      </div>

      {listOpen ? (
        <RemainingExercises
          currentIndex={exerciseIndex}
          exercises={session.exercises}
          onClose={() => setListOpen(false)}
          onSelect={(index) => {
            onGoToExercise(index)
            setListOpen(false)
          }}
        />
      ) : null}

      {swapOpen && canSwap ? (
        <ExerciseSwapSheet
          currentExerciseId={exercise.exerciseId}
          doneSets={exercise.sets.filter(isDoneSet).length}
          fromLibrary={usesLibraryOptions}
          muscleGroup={exercise.muscleGroup}
          onClose={() => setSwapOpen(false)}
          onSelect={(variant) => {
            onSwapExercise(variant)
            setSwapOpen(false)
          }}
          variants={swapOptions}
        />
      ) : null}

      {showFormGuide && formGuideExercise ? (
        <ExerciseDetailModal
          exercise={formGuideExercise}
          onClose={() => setShowFormGuide(false)}
        />
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Week number derived from the install date, so nothing has to be selected. */
function getCurrentProgramWeek(activeProgram: ActiveWorkoutProgram, today: Date): number | null {
  const durationWeeks = Number(activeProgram.durationWeeks)
  if (!Number.isInteger(durationWeeks) || durationWeeks < 1) {
    return null
  }
  if (activeProgram.cycleWeeks === 2) {
    return Math.min(durationWeeks, 1 + weeksSinceStart(activeProgram.installedAt, today))
  }

  const installedAt = activeProgram.installedAt
    ? new Date(activeProgram.installedAt).getTime()
    : Number.NaN
  if (!Number.isFinite(installedAt)) {
    return 1
  }

  const elapsedWeeks = Math.floor(
    Math.max(0, today.getTime() - installedAt) / (7 * 24 * 60 * 60 * 1000),
  )
  return Math.min(durationWeeks, elapsedWeeks + 1)
}

function getProgramWeekGuidance(
  activeProgram: ActiveWorkoutProgram,
  programWeek: number | null,
): string[] {
  if (!programWeek) {
    return []
  }

  const phase = activeProgram.progressionPhases.find((item) =>
    item.weeks.includes(programWeek),
  )
  if (!phase) {
    return [translateText('guidance.programWeek', { week: programWeek })]
  }

  // The phase's own wording comes from the installed program's JSON, so it
  // stays in whatever language that program was written in; only the labels
  // around it are translated.
  return [
    translateText('guidance.weekPhase', {
      week: programWeek,
      phase: phase.name,
      guidance: phase.volumeGuidance,
    }),
    phase.rirGuidance,
    ...phase.priorities.map((priority) =>
      translateText('guidance.priority', { value: priority }),
    ),
    ...(phase.restrictions ?? []).map((restriction) =>
      translateText('guidance.restriction', { value: restriction }),
    ),
  ].filter((item) => item.trim().length > 0)
}

function getProgramWeekProgressionMode(
  activeProgram: ActiveWorkoutProgram,
  programWeek: number | null,
): 'standard' | 'recovery' {
  if (!programWeek) {
    return 'standard'
  }

  const phase = activeProgram.progressionPhases.find((item) =>
    item.weeks.includes(programWeek),
  )
  return phase?.setVolumeMultiplier ? 'recovery' : 'standard'
}

interface SelectableWorkout {
  exercises: Parameters<typeof getExerciseSlotKey>[0][]
}

function createDefaultSelections(
  workout: SelectableWorkout,
  location: TrainingLocation,
): WorkoutExerciseSelections {
  return workout.exercises.reduce<WorkoutExerciseSelections>(
    (result, exercise, index) => {
      if (!exercise.alternatives && !exercise.optional) {
        return result
      }

      result[getExerciseSlotKey(exercise, index)] = {
        included: !exercise.optional,
        variantIds: exercise.alternatives
          ? getDefaultVariantIds(exercise, location)
          : [],
      }
      return result
    },
    {},
  )
}

function resolveStandalone(
  workout: StandaloneWorkout,
  location: TrainingLocation,
): StandaloneWorkout {
  return {
    ...workout,
    exercises: resolveWorkoutDefinition(workout, {
      location,
      programWeek: null,
      selections: createDefaultSelections(workout, location),
    }).exercises,
  }
}

/** First set that has not been worked through yet. */
function resumeSetIndex(exercise: ActiveExercise | undefined): number {
  if (!exercise || !Array.isArray(exercise.sets)) {
    return 0
  }

  const firstOpen = exercise.sets.findIndex((set) => !isDoneSet(set))
  return firstOpen === -1 ? Math.max(0, exercise.sets.length - 1) : firstOpen
}

/**
 * Seeds the log inputs for the set about to be worked.
 *
 * Reps are left blank because they genuinely change set to set, but the weight
 * on the bar usually does not: carrying the last one forward within the same
 * exercise saves retyping it for every set. Completed entries keep their
 * exact values, including a deliberately blank weight.
 */
function seedSetFromPrevious(
  sets: ActiveSet[],
  setIndex: number,
): ActiveSet | undefined {
  const current = sets[setIndex]
  if (!current || isDoneSet(current) || current.weightKg !== null) {
    return current
  }

  for (let index = setIndex - 1; index >= 0; index -= 1) {
    const previous = sets[index]
    if (previous && previous.weightKg !== null) {
      return { ...current, weightKg: previous.weightKg }
    }
  }

  return current
}

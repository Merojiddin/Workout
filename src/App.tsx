import {
  cloneElement,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import './App.css'
import type { Session } from '@supabase/supabase-js'
import { ErrorBoundary } from './components/ErrorBoundary'
import { GlobalErrorToast } from './components/GlobalErrorToast'
import { Layout } from './components/Layout'
import { LazyPageBoundary } from './components/LazyPageBoundary'
import { LoadingState } from './components/LoadingState'
import { ProtectedRoute } from './components/ProtectedRoute'
import { SignOutButton } from './components/SignOutButton'
import { useAuth } from './context/AuthContext'
import { usePageNavigation } from './hooks/usePageNavigation'
import { useAutoSync } from './hooks/useAutoSync'
import { useT } from './i18n'
import { More } from './pages/More'
import { Nutrition } from './pages/Nutrition'
import { ProfileSetup } from './pages/ProfileSetup'
import { ProgramSetup } from './pages/ProgramSetup'
import { TodayWorkout } from './pages/TodayWorkout'
import { invalidateCloudDownloads, syncCloudToLocal, syncProgramDocumentsToLocal } from './services/syncService'
import { hasActiveWorkoutProgram } from './utils/activeWorkoutProgram'
import {
  hasCompletedProfileOnboarding,
  notifyUserProfileSettingsChanged,
} from './utils/settingsUtils'

// Today's Workout and Nutrition are the two screens the app is for, so they
// stay eager and never wait on a chunk download. The More pages are all
// code-split; Body Check-in is the last page pulling in recharts, the largest
// dependency, and must not reach the entry bundle.
const Progress = lazy(() =>
  import('./pages/Progress').then((m) => ({ default: m.Progress })),
)
const Profile = lazy(() =>
  import('./pages/Profile').then((m) => ({ default: m.Profile })),
)
const GuidedWorkouts = lazy(() =>
  import('./pages/GuidedWorkouts').then((m) => ({ default: m.GuidedWorkouts })),
)
const WeeklyPlan = lazy(() =>
  import('./pages/WeeklyPlan').then((m) => ({ default: m.WeeklyPlan })),
)
const BodyCheckIn = lazy(() =>
  import('./pages/BodyCheckIn').then((m) => ({ default: m.BodyCheckIn })),
)
const ExerciseLibrary = lazy(() =>
  import('./pages/ExerciseLibrary').then((m) => ({ default: m.ExerciseLibrary })),
)
const WeeklyReview = lazy(() =>
  import('./pages/WeeklyReview').then((m) => ({ default: m.WeeklyReview })),
)
const Settings = lazy(() =>
  import('./pages/Settings').then((m) => ({ default: m.Settings })),
)
const Privacy = lazy(() =>
  import('./pages/Privacy').then((m) => ({ default: m.Privacy })),
)
const Disclaimer = lazy(() =>
  import('./pages/Disclaimer').then((m) => ({ default: m.Disclaimer })),
)
const PreDeployChecklist = lazy(() =>
  import('./pages/PreDeployChecklist').then((m) => ({
    default: m.PreDeployChecklist,
  })),
)

function App() {
  const { user } = useAuth()
  return (
    <>
      <GlobalErrorToast />
      <ProtectedRoute>
        <AuthedApp key={user?.id ?? 'local'} />
      </ProtectedRoute>
    </>
  )
}

function AuthedApp() {
  const { user, session } = useAuth()
  const userId = user?.id ?? null
  const sessionConfirmed = Boolean(userId && (session as Session | null)?.user.id === userId)
  const t = useT()
  const [cachedProgramAtStart] = useState(hasActiveWorkoutProgram)
  const [programCheck, setProgramCheck] = useState<'checking' | 'ready' | 'failed' | 'cleared'>('checking')
  const [checkAttempt, setCheckAttempt] = useState(0)
  const retryProgramCheck = useCallback(() => {
    setProgramCheck('checking')
    setCheckAttempt((attempt) => attempt + 1)
  }, [])
  const { activePage, canGoBack, navigate, back, goHome } = usePageNavigation()
  // Bumped after cloud->local hydration so pages re-read the refreshed mirror.
  const [dataVersion, setDataVersion] = useState(0)
  // Accounts choose a program during setup. Re-read on
  // every dataVersion bump: a cloud pull can deliver the program this account
  // installed on another device.
  const hasProgram = useMemo(
    () => hasActiveWorkoutProgram(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, dataVersion, programCheck],
  )
  // The profile ships empty, so a new account is offered one step to fill in
  // the few measurements the progress screens use. Asked once and skippable;
  // re-read on a dataVersion bump because a cloud pull can arrive with the
  // profile this account already filled in on another device.
  const [profileAsked, setProfileAsked] = useState(false)
  const needsProfileSetup = useMemo(
    () => !hasCompletedProfileOnboarding(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, dataVersion, profileAsked, programCheck],
  )
  // Clearing local data removes the installed program, so the program gate has
  // to be re-asked and the pages re-mounted -- otherwise the app keeps showing
  // the profile and plan that were just deleted, with no route back to setup.
  const handleDataCleared = useCallback(() => {
    setDataVersion((version) => version + 1)
    goHome()
    notifyUserProfileSettingsChanged()
    setProfileAsked(false)
    if (userId) {
      invalidateCloudDownloads({ id: userId })
      setProgramCheck('cleared')
    }
  }, [goHome, userId])
  const autoSync = useAutoSync(user)

  useEffect(() => {
    if (!userId) return
    // A remembered offline identity can open its local plan. Only an
    // authenticated session can establish that the cloud catalog is empty.
    if (!sessionConfirmed) {
      setProgramCheck('failed')
      return
    }
    let active = true
    const report = (checked: boolean) => {
      if (active) setProgramCheck((previous) => previous === 'cleared' ? previous : checked ? 'ready' : 'failed')
    }
    syncCloudToLocal(user, { onProgramsChecked: report }).then((summary) => {
      if (!active) return
      // The program check has already released first-run setup. Refresh the
      // other screens if a subsequent download supplied data for them.
      if (summary.workoutSessions || summary.bodyCheckIns || summary.nutritionLogs ||
          summary.customLibrary || summary.guidedWorkouts ||
          (cachedProgramAtStart && (summary.customPlan || summary.userPrograms || summary.settings))) {
        setDataVersion((version) => version + 1)
        notifyUserProfileSettingsChanged()
      }
    }).catch(() => report(false))
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, sessionConfirmed, cachedProgramAtStart])

  useEffect(() => {
    if (!checkAttempt || !userId) return
    if (!sessionConfirmed) {
      setProgramCheck('failed')
      return
    }
    let active = true
    syncProgramDocumentsToLocal(user).then((result) => {
      if (active) setProgramCheck(result.checked ? 'ready' : 'failed')
    }).catch(() => {
      if (active) setProgramCheck('failed')
    })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkAttempt, userId, sessionConfirmed])

  useEffect(() => {
    if (programCheck !== 'failed' || (cachedProgramAtStart && hasProgram)) return
    window.addEventListener('online', retryProgramCheck)
    return () => window.removeEventListener('online', retryProgramCheck)
  }, [programCheck, cachedProgramAtStart, hasProgram, retryProgramCheck])

  function renderPage() {
    switch (activePage) {
      case 'progress':
        return <Progress onNavigate={navigate} />
      case 'profile':
        return <Profile onNavigate={navigate} />
      case 'nutrition':
        return <Nutrition />
      case 'more':
        return <More onNavigate={navigate} />
      case 'guided-workouts':
        return <GuidedWorkouts />
      case 'weekly-plan':
        return <WeeklyPlan onNavigate={navigate} />
      case 'body-check-in':
        return <BodyCheckIn />
      case 'exercise-library':
        return <ExerciseLibrary />
      case 'weekly-review':
        return <WeeklyReview />
      case 'settings':
        return (
          <Settings onDataCleared={handleDataCleared} onNavigate={navigate} />
        )
      case 'privacy':
        return <Privacy />
      case 'disclaimer':
        return <Disclaimer />
      case 'pre-deploy-checklist':
        return <PreDeployChecklist />
      case 'today-workout':
      default:
        return <TodayWorkout onNavigate={navigate} />
    }
  }

  if (userId && (!cachedProgramAtStart || !hasProgram) && programCheck !== 'ready') {
    return (
      <main className="auth-page">
        <div className="auth-card">
          {programCheck === 'checking' ? <LoadingState label={t('sync.checkingPlan')} /> : (
            <>
              <p role="status">{t(programCheck === 'cleared' ? 'sync.planMirrorCleared' : 'sync.checkPlanFailed')}</p>
              <button className="workout-primary-button" type="button" onClick={retryProgramCheck}>
                {t(programCheck === 'cleared' ? 'sync.loadAccountPlans' : 'action.retry')}
              </button>
            </>
          )}
          <SignOutButton />
        </div>
      </main>
    )
  }

  if (!hasProgram) {
    return (
      <ErrorBoundary onGoHome={goHome}>
        <ProgramSetup
          key={userId ?? 'local'}
          onInstalled={() => {
            setDataVersion((version) => version + 1)
          }}
        />
      </ErrorBoundary>
    )
  }

  if (needsProfileSetup) {
    return (
      <ErrorBoundary onGoHome={goHome}>
        <ProfileSetup
          key={userId ?? 'local'}
          onDone={() => {
            setProfileAsked(true)
            setDataVersion((version) => version + 1)
            // The nav reads the name straight from the profile mirror.
            notifyUserProfileSettingsChanged()
          }}
        />
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary onGoHome={goHome}>
      <Layout
        activePage={activePage}
        canGoBack={canGoBack}
        onBack={back}
        onNavigate={navigate}
        syncMessage={autoSync.syncMessage}
        syncTone={autoSync.syncTone}
      >
        <LazyPageBoundary pageKey={activePage}>
          <Suspense fallback={<LoadingState />}>
            {cloneElement(renderPage(), {
              // userId is part of the key so switching accounts tears down any
              // page state still holding the previous user's data.
              key: `${activePage}-${userId ?? 'local'}-${dataVersion}`,
            })}
          </Suspense>
        </LazyPageBoundary>
      </Layout>
    </ErrorBoundary>
  )
}

export default App

import { AlertTriangle, ArrowRight, CheckCircle2, ChevronDown, Clock3, Dumbbell, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { CopyProgramPrompt } from '../components/CopyProgramPrompt'
import { LanguageToggle } from '../components/LanguageToggle'
import { SignOutButton } from '../components/SignOutButton'
import { useAuth } from '../context/AuthContext'
import { createStarterWorkout, starterMovements } from '../data/starterWorkout'
import type { TrainingLocation } from '../data/workoutPlan'
import { useT } from '../i18n'
import { translateExerciseText } from '../i18n/exercises'
import {
  deleteUserWorkoutProgram,
  parseWorkoutProgramInput,
  saveUserWorkoutProgram,
  type ParsedWorkoutProgramResult,
  type UserWorkoutProgram,
} from '../utils/userWorkoutPrograms'
import { getWorkoutDisplaySettings } from '../utils/settingsUtils'
import { resolveStorageKey, USER_WORKOUT_PROGRAMS_KEY } from '../utils/storageUtils'
import { selectWorkoutProgram } from '../utils/workoutProgramLibrary'
import './ProgramSetup.css'

interface ProgramSetupProps {
  onInstalled: () => void
}

/** First-run selection. Neither opening this page nor previewing a file installs a plan. */
export function ProgramSetup({ onInstalled }: ProgramSetupProps) {
  const { user } = useAuth()
  const t = useT()
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState<ParsedWorkoutProgramResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'file' | 'starter' | 'import' | null>(null)
  const [destination, setDestination] = useState<TrainingLocation | 'both'>(
    () => getWorkoutDisplaySettings().trainingLocation as TrainingLocation,
  )
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy('file')
    setError('')
    setFileName('')
    setResult(null)
    setText('')
    try {
      const contents = await file.text()
      setText(contents)
      setFileName(file.name)
      setResult(parseWorkoutProgramInput(contents))
    } catch {
      setError(t('setup.program.readFailed', { name: file.name }))
    } finally {
      setBusy(null)
    }
  }

  async function install(choice: 'starter' | 'import') {
    setError('')
    let program: UserWorkoutProgram
    const preferredLocation = getWorkoutDisplaySettings().trainingLocation as TrainingLocation
    let location = preferredLocation
    if (choice === 'starter') {
      program = { ...createStarterWorkout(), source: 'pasted', savedAt: new Date().toISOString() }
    } else {
      const parsed = result?.success ? result : parseWorkoutProgramInput(text)
      setResult(parsed)
      if (!parsed.success || !parsed.program) return
      program = {
        ...parsed.program,
        trainingLocations: destination === 'both' ? ['home', 'gym'] : [destination],
      }
      location = destination === 'both' ? preferredLocation : destination
    }

    setBusy(choice)
    const catalogKey = resolveStorageKey(USER_WORKOUT_PROGRAMS_KEY)
    const saved = saveUserWorkoutProgram(program)
    try {
      if (!saved.success) {
        setError(saved.message)
        return
      }
      const installed = await selectWorkoutProgram(saved.program, location, user)
      if (!installed.success) {
        // The catalog insertion preceded the selection transaction. Revert just
        // that new entry so another attempt cannot accumulate duplicate plans.
        if (resolveStorageKey(USER_WORKOUT_PROGRAMS_KEY) === catalogKey) {
          deleteUserWorkoutProgram(saved.program.id, saved.program.version)
        }
        setError(installed.message)
        return
      }
      window.scrollTo(0, 0)
      onInstalled()
    } finally {
      setBusy(null)
    }
  }

  const program = result?.success ? result.program : null

  return (
    <main className="program-setup first-plan">
      <header className="first-plan__top">
        <span className="first-plan__brand"><Dumbbell aria-hidden="true" size={22} />{t('brand.name')}</span>
        <LanguageToggle variant="segmented" />
      </header>
      <div className="first-plan__intro">
        <div className="setup-account-row">
          <p className="profile-setup__step">{t('setup.step1')}</p>
          <SignOutButton />
        </div>
        <h1>{t('setup.program.title')}</h1>
        <p className="program-setup__subtitle">{t('setup.program.subtitle')}</p>
      </div>

      <section className="first-plan__starter" aria-labelledby="starter-title">
        <div className="first-plan__card-heading">
          <h2 id="starter-title">{t('setup.starter.name')}</h2>
          <span><Clock3 size={15} aria-hidden="true" />{t('guided.minutes', { count: 10 })}</span>
        </div>
        <p>{t('setup.starter.description')}</p>
        <ul className="first-plan__moves">
          {starterMovements.map((exercise) => (
            <li key={exercise.id}>
              <span>{translateExerciseText(exercise.name, exercise.name)}</span>
              <small>{t('setup.starter.target')}</small>
            </li>
          ))}
        </ul>
        <button
          className="workout-primary-button program-setup__install"
          disabled={busy !== null}
          onClick={() => void install('starter')}
          type="button"
        >
          {busy === 'starter' ? t('setup.program.installing') : t('setup.starter.choose')}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>

      <details className="first-plan__import">
        <summary><Upload size={20} aria-hidden="true" />{t('setup.program.import')}<ChevronDown size={17} aria-hidden="true" /></summary>
        <div className="first-plan__import-body">
          <label className="paste-program__destination">
            <span>{t('paste.destination')}</span>
            <select
              disabled={busy !== null}
              value={destination}
              onChange={(event) => setDestination(event.target.value as TrainingLocation | 'both')}
            >
              <option value="home">{t('paste.location.home')}</option>
              <option value="gym">{t('paste.location.gym')}</option>
              <option value="both">{t('paste.location.both')}</option>
            </select>
          </label>
          <input
            accept="application/json,.json"
            aria-label={t('setup.program.chooseFile')}
            className="paste-program__file-input"
            disabled={busy !== null}
            onChange={handleFileChange}
            ref={fileInputRef}
            type="file"
          />
          <button
            className="workout-secondary-button program-setup__upload"
            disabled={busy !== null}
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            <Upload size={17} aria-hidden="true" />
            {t('setup.program.chooseFile')}
          </button>
          {fileName && <p className="program-setup__file-name">{t('setup.program.loaded', { name: fileName })}</p>}
          <label className="settings-field">
            {t('setup.program.pasteInstead')}
            <textarea
              autoCapitalize="none"
              className="paste-program__textarea"
              disabled={busy !== null}
              onChange={(event) => {
                setText(event.target.value)
                setResult(null)
                setFileName('')
                setError('')
              }}
              rows={4}
              spellCheck={false}
              value={text}
            />
          </label>
          <details className="program-setup__paste">
            <summary>{t('setup.program.convert')}</summary>
            <p className="program-setup__hint">{t('setup.program.pasteHint')}</p>
            <CopyProgramPrompt destination={destination} />
          </details>
          {program && (
            <div className="paste-program__result paste-program__result--ok" role="status">
              <p className="paste-program__result-title">
                <CheckCircle2 size={17} aria-hidden="true" />
                {t('setup.program.looksGood', { name: program.name, days: program.days.length })}
                {program.cycleWeeks === 2 && <> · {t('plan.alternating')}</>}
              </p>
            </div>
          )}
          {result && !result.success && (
            <div className="paste-program__result paste-program__result--error" role="alert">
              <p className="paste-program__result-title">
                <AlertTriangle size={17} aria-hidden="true" />{t('setup.program.unusable')}
              </p>
              <ul className="paste-program__issues">
                {result.errors.map((message) => <li key={message}>{message}</li>)}
              </ul>
            </div>
          )}
          <button
            className="workout-primary-button program-setup__install"
            disabled={busy !== null || text.trim() === ''}
            onClick={() => void install('import')}
            type="button"
          >
            {busy === 'import' ? t('setup.program.installing') : t('setup.program.install')}
          </button>
        </div>
      </details>
      {error && <p className="paste-program__result paste-program__result--error" role="alert">{error}</p>}
    </main>
  )
}

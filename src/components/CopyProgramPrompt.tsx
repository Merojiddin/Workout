import { Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { TrainingLocation } from '../data/workoutPlan'
import { useLanguage, useT } from '../i18n'
import type { CycleWeek } from '../utils/workoutSchedule'
import { getUserProfileSettings } from '../utils/settingsUtils'
import { buildProgramAuthoringPrompt } from '../utils/userWorkoutPrograms'

type Destination = TrainingLocation | 'both'

export function CopyProgramPrompt({ destination }: { destination: Destination }) {
  const { t, language } = useLanguage()
  const [cycleWeeks, setCycleWeeks] = useState<CycleWeek>(2)
  return (
    <>
      <label className="paste-program__destination">
        <span>{t('paste.promptSchedule')}</span>
        <select value={cycleWeeks} onChange={(event) => setCycleWeeks(event.target.value === '2' ? 2 : 1)}>
          <option value={2}>{t('paste.alternateWeeks')}</option>
          <option value={1}>{t('paste.repeatWeek')}</option>
        </select>
        {cycleWeeks === 2 && <small>{t('paste.cycleHint')}</small>}
      </label>
      <PromptClipboardButton key={`${language}/${destination}/${cycleWeeks}`}
        destination={destination} cycleWeeks={cycleWeeks} />
      {cycleWeeks === 2 && destination === 'gym' && (
        <a className="paste-program__sample" href="/programs/two-week-gym.json" download>
          {t('paste.gymSample')}
        </a>
      )}
    </>
  )
}

function PromptClipboardButton({ destination, cycleWeeks }: { destination: Destination; cycleWeeks: CycleWeek }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const [manualPrompt, setManualPrompt] = useState('')
  const promptRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2500)
    return () => window.clearTimeout(timer)
  }, [copied])

  useEffect(() => {
    if (manualPrompt) promptRef.current?.select()
  }, [manualPrompt])

  async function copy() {
    const prompt = buildProgramAuthoringPrompt(getUserProfileSettings(), { destination, cycleWeeks })
    try {
      await navigator.clipboard.writeText(prompt)
      setCopied(true)
      setManualPrompt('')
    } catch {
      setCopied(false)
      setManualPrompt(prompt)
      promptRef.current?.select()
    }
  }

  return (
    <>
      <button
        className="workout-secondary-button paste-program__prompt-button"
        onClick={copy}
        type="button"
      >
        <Copy size={17} strokeWidth={2.4} aria-hidden="true" />
        <span aria-live="polite">{copied ? t('action.copied') : t('setup.program.copyPrompt')}</span>
      </button>
      {manualPrompt && (
        <label className="settings-field">
          {t('setup.program.selectPrompt')}
          <textarea
            className="paste-program__textarea"
            readOnly
            ref={promptRef}
            rows={4}
            value={manualPrompt}
          />
        </label>
      )}
    </>
  )
}

import { UserRound } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { nicknameFromEmail } from '../hooks/useProfileIdentity'
import { LanguageToggle } from '../components/LanguageToggle'
import { SignOutButton } from '../components/SignOutButton'
import { useT, type MessageKey } from '../i18n'
import { addToSyncQueue } from '../utils/offlineSyncQueue'
import {
  getUserProfileSettings,
  markProfileOnboardingCompleted,
  saveUserProfileSettingsSafely,
} from '../utils/settingsUtils'

interface ProfileSetupProps {
  onDone: () => void
}

/** Only what the app actually uses to show progress. Everything else lives in Settings. */
const fields = [
  {
    id: 'heightCm',
    labelKey: 'setup.profile.height',
    unitKey: 'unit.cm',
    minimum: 1,
  },
  {
    id: 'currentWeightKg',
    labelKey: 'setup.profile.currentWeight',
    unitKey: 'unit.kg',
    minimum: 0.1,
  },
  {
    id: 'goalWeightMinKg',
    labelKey: 'setup.profile.goalWeightFrom',
    unitKey: 'unit.kg',
    minimum: 0.1,
  },
  {
    id: 'goalWeightMaxKg',
    labelKey: 'setup.profile.goalWeightTo',
    unitKey: 'unit.kg',
    minimum: 0.1,
  },
] as const satisfies ReadonlyArray<{
  id: string
  labelKey: MessageKey
  unitKey: MessageKey
  minimum: number
}>

/**
 * Second step of first-run setup, shown once per account after a program is
 * installed.
 *
 * The profile ships empty - no name, no measurements - because the app never
 * shows one person's data to another. That leaves Body Check-in with nothing
 * to compare against, so this asks for the few numbers those screens use. It
 * is skippable on purpose: the app works without them and Settings > Profile
 * can fill them in later.
 */
export function ProfileSetup({ onDone }: ProfileSetupProps) {
  const { user } = useAuth()
  const t = useT()
  // Skipping is fine: the email's local part becomes the nickname until a name
  // is entered, so the placeholder shows the person what they will be called.
  const emailNickname = nicknameFromEmail(user?.email)
  const [stored] = useState(() => getUserProfileSettings().profile)
  const [name, setName] = useState<string>(stored.name)
  const [changes, setChanges] = useState<Record<string, string>>({})
  const [error, setError] = useState<MessageKey | null>(null)

  function finish(save: boolean) {
    if (save && (name !== stored.name || Object.keys(changes).length > 0)) {
      const current = getUserProfileSettings()
      const profile = {
        ...current.profile,
        ...(name !== stored.name && { name: name.trim() }),
        ...changes,
      }
      if (profile.goalWeightMinKg && profile.goalWeightMaxKg &&
          Number(profile.goalWeightMinKg) > Number(profile.goalWeightMaxKg)) {
        setError('setup.profile.goalRange')
        return
      }
      const saved = saveUserProfileSettingsSafely({ ...current, profile })
      if (!saved.success) {
        setError('setup.profile.saveFailed')
        return
      }
      if (user && !addToSyncQueue({
        type: 'userSettings',
        action: 'update',
        payload: { id: 'userSettings', value: saved.settings },
      })) {
        saveUserProfileSettingsSafely(current)
        setError('setup.profile.saveFailed')
        return
      }
    }

    if (!markProfileOnboardingCompleted()) {
      setError('setup.profile.saveFailed')
      return
    }
    window.scrollTo(0, 0)
    onDone()
  }

  const hasChanges = name !== stored.name || Object.keys(changes).length > 0

  return (
    <form
      className="program-setup profile-setup"
      onChange={() => setError(null)}
      onSubmit={(event) => {
        event.preventDefault()
        finish(true)
      }}
    >
      <div className="program-setup__brand" aria-hidden="true">
        <UserRound size={26} strokeWidth={2.4} />
      </div>
      <LanguageToggle variant="segmented" className="program-setup__language" />
      <div className="setup-account-row">
        <p className="profile-setup__step">{t('setup.step2')}</p>
        <SignOutButton />
      </div>
      <h1>{t('setup.profile.title')}</h1>
      <p className="program-setup__subtitle">{t('setup.profile.subtitle')}</p>

      <label className="settings-field">
        {t('settings.name')}
        <input
          autoComplete="name"
          className="settings-input"
          onChange={(event) => setName(event.target.value)}
          placeholder={emailNickname || t('setup.profile.namePlaceholder')}
          type="text"
          value={name}
        />
      </label>

      <div className="profile-setup__grid">
        {fields.map((field) => (
          <label className="settings-field" key={field.id}>
            {t('setup.profile.fieldWithUnit', {
              label: t(field.labelKey),
              unit: t(field.unitKey),
            })}
            <input
              className="settings-input"
              min={field.minimum}
              onChange={(event) =>
                setChanges((current) => ({
                  ...current,
                  [field.id]: event.target.value,
                }))
              }
              step="any"
              type="number"
              value={changes[field.id] ?? stored[field.id] ?? ''}
            />
          </label>
        ))}
      </div>

      {error && <p className="paste-program__result paste-program__result--error" role="alert">{t(error)}</p>}
      <button
        className="workout-primary-button program-setup__install"
        type="submit"
      >
        {hasChanges ? t('setup.profile.saveAndContinue') : t('action.continue')}
      </button>
      <button
        className="profile-setup__skip"
        onClick={() => finish(false)}
        type="button"
      >
        {t('setup.profile.skip')}
      </button>
    </form>
  )
}

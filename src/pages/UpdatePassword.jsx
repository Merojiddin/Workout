import { Dumbbell, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authErrorMessage } from '../utils/authErrors'
import { offerToSavePassword } from '../utils/browserPassword'
import { PasswordField } from '../components/PasswordField'
import { SignOutButton } from '../components/SignOutButton'
import { LanguageToggle } from '../components/LanguageToggle'
import { useT } from '../i18n'

const MIN_PASSWORD_LENGTH = 8

/**
 * Shown after the user opens a password-reset link. Supabase has already
 * signed them in with a recovery session at that point, so this screen only
 * has to set the new password.
 */
export function UpdatePassword() {
  const { updatePassword, user } = useAuth()
  const t = useT()
  const [status, setStatus] = useState('idle') // idle | loading | error | done
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const password = fields.get('password')

    if (password.length < MIN_PASSWORD_LENGTH) {
      setStatus('error')
      setMessage(t('auth.update.tooShort', { count: MIN_PASSWORD_LENGTH }))
      return
    }
    if (password !== fields.get('confirmPassword')) {
      setStatus('error')
      setMessage(t('auth.update.mismatch'))
      return
    }

    setStatus('loading')
    setMessage('')

    const { data, error } = await updatePassword(password)
    if (error) {
      setStatus('error')
      setMessage(authErrorMessage(error, t('auth.update.failed')))
      return
    }

    void offerToSavePassword(data?.user?.email, password)
    setStatus('done')
    setMessage(t('auth.update.done'))
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="auth-brand__icon" aria-hidden="true">
            <Dumbbell size={22} strokeWidth={2.4} />
          </span>
          {t('brand.name')}
        </div>
        <LanguageToggle variant="segmented" className="auth-language" />
        <h1>{t('auth.update.title')}</h1>
        <p className="auth-subtitle">{t('auth.update.subtitle')}</p>

        {status === 'done' ? (
          <div className="auth-success" role="status">
            <p>{message}</p>
          </div>
        ) : (
          <form autoComplete="on" className="auth-form" method="post" name="reset-password" onSubmit={handleSubmit}>
            <input autoComplete="username" hidden name="email" readOnly type="email" value={user?.email ?? ''} />
            <PasswordField
              autoComplete="new-password"
              id="reset-password"
              label={t('auth.newPassword')}
              minLength={MIN_PASSWORD_LENGTH}
              name="password"
            />
            <PasswordField
              autoComplete="new-password"
              id="reset-confirm-password"
              label={t('auth.confirmNewPassword')}
              minLength={MIN_PASSWORD_LENGTH}
              name="confirmPassword"
            />

            {status === 'error' ? (
              <p className="auth-error" role="alert">
                {message}
              </p>
            ) : null}

            <button
              className="workout-primary-button"
              disabled={status === 'loading'}
              type="submit"
            >
              <KeyRound size={19} strokeWidth={2.4} aria-hidden="true" />
              {status === 'loading'
                ? t('auth.update.submitting')
                : t('auth.update.submit')}
            </button>
          </form>
        )}
        <SignOutButton />
      </div>
    </div>
  )
}

import { Dumbbell, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authErrorMessage } from '../utils/authErrors'
import { offerToSavePassword } from '../utils/browserPassword'
import { LanguageToggle } from '../components/LanguageToggle'
import { PasswordField } from '../components/PasswordField'
import { useT } from '../i18n'

export function Register({ onSwitch }) {
  const { signUp } = useAuth()
  const t = useT()
  const [status, setStatus] = useState('idle') // idle | loading | error | done
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const password = fields.get('password')
    setMessage('')

    if (password.length < 6) {
      setStatus('error')
      setMessage(t('auth.register.tooShort'))
      return
    }
    if (password !== fields.get('confirmPassword')) {
      setStatus('error')
      setMessage(t('auth.register.mismatch'))
      return
    }

    setStatus('loading')
    const { data, error } = await signUp(fields.get('email').trim(), password, fields.get('name').trim())
    if (error) {
      setStatus('error')
      setMessage(authErrorMessage(error, t('auth.register.failed')))
      return
    }

    // If email confirmation is on, there is no session yet.
    if (!data?.session) {
      setStatus('done')
      setMessage(t('auth.register.confirmEmail'))
      return
    }
    void offerToSavePassword(data.user?.email, password)
    setStatus('idle')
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
        {/* The sign-in screens are the first thing a new visitor sees, and
            Settings is behind them, so the picker travels with them. */}
        <LanguageToggle variant="segmented" className="auth-language" />
        <h1>{t('auth.register.title')}</h1>
        <p className="auth-subtitle">{t('auth.register.subtitle')}</p>

        {status === 'done' ? (
          <div className="auth-success" role="status">
            <p>{message}</p>
            <button
              className="workout-primary-button"
              onClick={() => onSwitch('login')}
              type="button"
            >
              {t('auth.backToSignIn')}
            </button>
          </div>
        ) : (
          <>
            <form autoComplete="on" className="auth-form" method="post" name="sign-up" onSubmit={handleSubmit}>
              <label className="auth-field">
                {t('auth.name')}
                <input
                  autoComplete="name"
                  id="register-name"
                  name="name"
                  type="text"
                />
              </label>
              <label className="auth-field">
                {t('auth.email')}
                <input
                  autoCapitalize="none"
                  autoComplete="username"
                  id="register-email"
                  name="email"
                  required
                  spellCheck={false}
                  type="email"
                />
              </label>
              <PasswordField
                autoComplete="new-password"
                id="register-password"
                label={t('auth.password')}
                name="password"
              />
              <PasswordField
                autoComplete="new-password"
                id="register-confirm-password"
                label={t('auth.confirmPassword')}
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
                <UserPlus size={19} strokeWidth={2.4} aria-hidden="true" />
                {status === 'loading'
                  ? t('auth.register.submitting')
                  : t('auth.register.submit')}
              </button>
            </form>

            <div className="auth-links">
              <span>
                {t('auth.register.haveAccount')}{' '}
                <button onClick={() => onSwitch('login')} type="button">
                  {t('auth.login.submit')}
                </button>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

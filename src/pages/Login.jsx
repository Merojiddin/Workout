import { Dumbbell, LogIn } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authErrorMessage } from '../utils/authErrors'
import { offerToSavePassword } from '../utils/browserPassword'
import { LanguageToggle } from '../components/LanguageToggle'
import { PasswordField } from '../components/PasswordField'
import { useT } from '../i18n'

export function Login({ onSwitch }) {
  const { signIn } = useAuth()
  const t = useT()
  const [status, setStatus] = useState('idle') // idle | loading | error
  const [message, setMessage] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const email = fields.get('email').trim()
    const password = fields.get('password')
    setStatus('loading')
    setMessage('')

    const { data, error } = await signIn(email, password)
    if (error) {
      setStatus('error')
      setMessage(authErrorMessage(error, t('auth.login.failed')))
      return
    }
    if (data?.session) void offerToSavePassword(data.user?.email, password)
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
        <h1>{t('auth.login.title')}</h1>
        <p className="auth-subtitle">{t('auth.login.subtitle')}</p>

        <form autoComplete="on" className="auth-form" method="post" name="sign-in" onSubmit={handleSubmit}>
          <label className="auth-field">
            {t('auth.email')}
            <input
              autoCapitalize="none"
              autoComplete="username"
              id="login-email"
              name="email"
              required
              spellCheck={false}
              type="email"
            />
          </label>
          <PasswordField
            autoComplete="current-password"
            id="current-password"
            label={t('auth.password')}
            name="password"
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
            <LogIn size={19} strokeWidth={2.4} aria-hidden="true" />
            {status === 'loading'
              ? t('auth.login.submitting')
              : t('auth.login.submit')}
          </button>
        </form>

        <div className="auth-links">
          <button onClick={() => onSwitch('forgot')} type="button">
            {t('auth.login.forgot')}
          </button>
          <span>
            {t('auth.login.newHere')}{' '}
            <button onClick={() => onSwitch('register')} type="button">
              {t('auth.login.createAccount')}
            </button>
          </span>
        </div>
      </div>
    </div>
  )
}

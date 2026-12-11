import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useT } from '../i18n'

export function SignOutButton() {
  const { isSupabaseConfigured, signOut, user } = useAuth()
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  if (!isSupabaseConfigured || !user) return null

  async function handleSignOut() {
    setBusy(true)
    setFailed(false)
    try {
      const result = await signOut()
      setFailed(Boolean(result?.error))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="account-sign-out">
      <button
        className="settings-auth-button"
        disabled={busy}
        onClick={handleSignOut}
        type="button"
      >
        <LogOut size={17} strokeWidth={2.4} aria-hidden="true" />
        {t(busy ? 'settings.signingOut' : 'settings.logout')}
      </button>
      {failed && <p className="auth-error" role="alert">{t('settings.notice.signOutFailed')}</p>}
    </div>
  )
}

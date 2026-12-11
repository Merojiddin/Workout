import { t } from '../i18n/t'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { authStorageKey, isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { isAuthServiceUnavailable } from '../utils/authErrors'
import { setStorageNamespace } from '../utils/storageUtils'
import {
  LAST_SIGNED_IN_USER_KEY,
  forgetSignedInUser,
  readLastSignedInUser,
  rememberSignedInUser,
} from '../utils/lastSignedInUser'

/**
 * Step 12 - Auth context.
 *
 * Wraps Supabase auth. In LOCAL MODE (no Supabase configured) it exposes a
 * stable "not configured" state: no user, not loading, and auth methods that
 * return a friendly error instead of throwing. The rest of the app can always
 * call useAuth() safely.
 */

const AuthContext = createContext(null)

/**
 * Where an emailed auth link should come back to: the origin the request was
 * made from. Supabase only honours it when the origin is in the project's
 * Redirect URLs allow list, otherwise it falls back to the Site URL.
 */
function authRedirectTo() {
  return typeof window !== 'undefined' ? window.location.origin : undefined
}

const notConfigured = {
  error: {
    message: t('auth.notConfigured'),
  },
}

export function AuthProvider({ children }) {
  // Offline startup can use the last verified account. When connected, first
  // let the SDK reconcile it with the session currently held by this browser.
  const [user, setUser] = useState(() =>
    isSupabaseConfigured ? readLastSignedInUser(authStorageKey) : null,
  )
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(() =>
    isSupabaseConfigured && (!user || globalThis.navigator?.onLine !== false),
  )
  const [recoveryUserId, setRecoveryUserId] = useState(null)
  const recoveryMode = Boolean(user && user.id === recoveryUserId)
  const appliedNamespaceRef = useRef(undefined)
  const authRevision = useRef(0)

  // Applied during render, not in an effect: pages read localStorage while
  // they render, so an effect would let the first render of a newly signed-in
  // user read the PREVIOUS user's data. The call is idempotent, and nothing is
  // copied into the new namespace - a new account sees only what it creates.
  const activeUserId = user?.id ?? null
  if (appliedNamespaceRef.current !== activeUserId) {
    setStorageNamespace(activeUserId)
    appliedNamespaceRef.current = activeUserId
  }

  function applySession(nextSession, recovery = false) {
    authRevision.current += 1
    setSession(nextSession)
    setUser(nextSession.user ?? null)
    setRecoveryUserId((previous) =>
      recovery || previous === nextSession.user?.id ? nextSession.user?.id ?? null : null,
    )
    rememberSignedInUser(nextSession.user)
    setLoading(false)
  }

  function applySignedOut() {
    authRevision.current += 1
    setSession(null)
    setUser(null)
    setRecoveryUserId(null)
    forgetSignedInUser()
    setLoading(false)
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return undefined
    }

    let active = true
    const initialRevision = authRevision.current

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active || authRevision.current !== initialRevision) return
        if (data?.session) {
          applySession(data.session)
        } else if (error) {
          // Null WITH an error means the session could not be confirmed, not
          // that it is gone: an expired access token plus an unreachable
          // network. auth-js keeps the refresh token on disk for exactly this
          // case, so hold the restored user and let the auto-refresh ticker
          // settle it - a truly dead token comes back as SIGNED_OUT below.
          setLoading(false)
        } else {
          applySignedOut()
        }
      })
      .catch(() => {
        // A thrown getSession is the same "cannot confirm" case as above.
        if (!active || authRevision.current !== initialRevision) return
        setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (!active || (event === 'INITIAL_SESSION' && authRevision.current !== initialRevision)) {
          return
        }

        if (nextSession) {
          applySession(nextSession, event === 'PASSWORD_RECOVERY')
          return
        }

        // Only an explicit sign-out clears the restored user. INITIAL_SESSION
        // also arrives with a null session when the startup refresh failed,
        // and that must not log the device out.
        if (event === 'SIGNED_OUT') {
          applySignedOut()
        }
      },
    )

    // An expired session cannot reach the SDK's normal sign-out notification
    // when token refresh is offline. Other tabs still observe its local removal.
    function onStorage(event) {
      if (![authStorageKey, LAST_SIGNED_IN_USER_KEY].includes(event.key) ||
          !event.oldValue || event.newValue !== null) return
      try {
        const record = JSON.parse(event.oldValue)
        const removedUserId = event.key === authStorageKey ? record?.user?.id : record?.id
        const remembered = readLastSignedInUser()
        if (removedUserId && removedUserId === appliedNamespaceRef.current &&
            (!remembered || remembered.id === removedUserId) &&
            window.localStorage.getItem(authStorageKey) === null) {
          applySignedOut()
        }
      } catch {
        // The SDK remains authoritative if browser storage cannot be read.
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      active = false
      window.removeEventListener('storage', onStorage)
      listener?.subscription?.unsubscribe()
    }
  }, [])

  async function signUp(email, password, name) {
    if (!supabase) {
      return notConfigured
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name: name ?? '' },
          // Without this the confirmation email points at whatever Site URL
          // the Supabase project has, which is one fixed origin. Sending the
          // origin the signup actually came from lands the link back on this
          // app - production for a production signup, localhost for dev.
          emailRedirectTo: authRedirectTo(),
        },
      })
      return { data, error }
    } catch (error) {
      return { error: { message: normalizeError(error) } }
    }
  }

  async function signIn(email, password) {
    if (!supabase) {
      return notConfigured
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      return { data, error }
    } catch (error) {
      return { error: { message: normalizeError(error) } }
    }
  }

  async function signOut() {
    if (!supabase) {
      return notConfigured
    }

    const revision = authRevision.current
    let error
    try {
      const result = await supabase.auth.signOut({ scope: 'local' })
      error = result.error
    } catch (failure) {
      error = failure
    }
    if (error && isAuthServiceUnavailable(error)) {
      try {
        const stored = window.localStorage.getItem(authStorageKey)
        const remembered = readLastSignedInUser()
        if (!stored && !remembered) {
          // Some SDK network failures have already completed the device logout.
          error = null
        } else if (authRevision.current === revision && user?.id &&
            (!remembered || remembered.id === user.id) &&
            (!stored || JSON.parse(stored)?.user?.id === user.id)) {
          // A failed refresh can leave credentials behind before signOut gets
          // to its cleanup. Remove only this project's three auth storage keys.
          const keys = [authStorageKey + '-code-verifier', authStorageKey + '-user', authStorageKey]
          for (const key of keys) window.localStorage.removeItem(key)
          if (keys.every((key) => window.localStorage.getItem(key) === null) && forgetSignedInUser()) {
            error = null
          } else {
            error = { message: t('settings.notice.signOutFailed') }
          }
        }
      } catch {
        error = { message: t('settings.notice.signOutFailed') }
      }
    }
    // The event usually arrives first. A newer sign-in wins over this request.
    if (!error && authRevision.current === revision) applySignedOut()
    return error ? { error: { message: normalizeError(error) } } : { error: null }
  }

  /**
   * Completes a password reset. Supabase signs the user in with a recovery
   * session when they open the emailed link, so this just updates the password
   * on the already-authenticated user.
   */
  async function updatePassword(password) {
    if (!supabase) {
      return notConfigured
    }

    try {
      const { data, error } = await supabase.auth.updateUser({ password })
      if (!error) {
        setRecoveryUserId((current) => current === user?.id ? null : current)
      }
      return { data, error }
    } catch (error) {
      return { error: { message: normalizeError(error) } }
    }
  }

  async function resetPassword(email) {
    if (!supabase) {
      return notConfigured
    }

    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authRedirectTo(),
      })
      return { data, error }
    } catch (error) {
      return { error: { message: normalizeError(error) } }
    }
  }

  const value = useMemo(
    () => ({
      user,
      session,
      loading,
      recoveryMode,
      isSupabaseConfigured,
      signUp,
      signIn,
      signOut,
      resetPassword,
      updatePassword,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, session, loading, recoveryMode],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    // Safe fallback so components never crash if used outside the provider.
    return {
      user: null,
      session: null,
      loading: false,
      recoveryMode: false,
      isSupabaseConfigured,
      signUp: async () => notConfigured,
      signIn: async () => notConfigured,
      signOut: async () => notConfigured,
      resetPassword: async () => notConfigured,
      updatePassword: async () => notConfigured,
    }
  }
  return context
}

function normalizeError(error) {
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message)
  }
  return 'Something went wrong. Please try again.'
}

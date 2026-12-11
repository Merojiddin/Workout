import { useCallback, useEffect, useState } from 'react'
import { pageLabels } from '../data/navigation'
import type { PageId } from '../types/navigation'
import { SHOW_DEV_PAGES } from '../utils/devFlags'

const home: PageId = 'today-workout'

function readNavigation() {
  const hash = window.location.hash
  const page = hash.slice(2) as PageId
  const valid = hash.startsWith('#/') && pageLabels.has(page) &&
    (page !== 'pre-deploy-checklist' || SHOW_DEV_PAGES)

  return {
    activePage: valid ? page : home,
    canGoBack: window.history.state?.workoutCanGoBack === true,
  }
}

/** Only page IDs appear in links. Supabase owns its sign-in and recovery fragments. */
export function usePageNavigation() {
  const [navigation, setNavigation] = useState(readNavigation)

  useEffect(() => {
    const refresh = () => setNavigation(readNavigation())
    window.addEventListener('popstate', refresh)
    window.addEventListener('hashchange', refresh)
    return () => {
      window.removeEventListener('popstate', refresh)
      window.removeEventListener('hashchange', refresh)
    }
  }, [])

  const navigate = useCallback((page: PageId) => {
    if (page === readNavigation().activePage) return
    window.history.pushState({ workoutCanGoBack: true }, '', `#/${page}`)
    setNavigation(readNavigation())
  }, [])

  const goHome = useCallback(() => {
    const url = new URL(window.location.href)
    if (url.hash.startsWith('#/')) url.hash = ''
    window.history.replaceState({ ...window.history.state, workoutCanGoBack: false }, '', url)
    setNavigation(readNavigation())
  }, [])

  return { ...navigation, navigate, goHome, back: () => window.history.back() }
}

import { useEffect, useLayoutEffect, useRef, type PropsWithChildren } from 'react'
import { ArrowLeft } from 'lucide-react'
import { BottomNav } from './BottomNav'
import { LanguageToggle } from './LanguageToggle'
import { NotificationCenter } from './NotificationCenter'
import { OfflineBanner } from './OfflineBanner'
import { ReloadAppButton } from './ReloadAppButton'
import { Sidebar } from './Sidebar'
import { useT } from '../i18n'
import { pageLabels } from '../data/navigation'
import type { PageId } from '../types/navigation'

interface LayoutProps extends PropsWithChildren {
  activePage: PageId
  canGoBack: boolean
  onBack: () => void
  onNavigate: (page: PageId) => void
  syncMessage?: string | null
  syncTone?: string
}

export function Layout({
  activePage,
  canGoBack,
  children,
  onBack,
  onNavigate,
  syncMessage,
  syncTone,
}: LayoutProps) {
  const t = useT()
  const mainRef = useRef<HTMLElement>(null)
  const previousPage = useRef(activePage)

  useLayoutEffect(() => {
    if (previousPage.current === activePage) return
    previousPage.current = activePage
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [activePage])

  const pageLabel = t(pageLabels.get(activePage) ?? 'nav.todayWorkout')
  useEffect(() => {
    document.title = `${pageLabel} · ${t('brand.name')}`
    return () => { document.title = t('brand.name') }
  }, [pageLabel, t])

  return (
    <div className={`app-shell app-shell--${activePage}`}>
      <Sidebar activePage={activePage} onNavigate={onNavigate} />
      <main aria-label={pageLabel} className="app-main" ref={mainRef} tabIndex={-1}>
        <OfflineBanner syncMessage={syncMessage} syncTone={syncTone} />
        {/* Local/cloud storage mode used to sit here as a permanent pill. It is
            status, not an action, so it now lives in Settings > Cloud Sync. */}
        <div className="app-main__topbar">
          {canGoBack ? (
            <button
              aria-label={t('nav.backAria')}
              className="app-back-button"
              onClick={onBack}
              type="button"
            >
              <ArrowLeft size={17} strokeWidth={2.4} aria-hidden="true" />
              <span>{t('nav.back')}</span>
            </button>
          ) : null}
          {/* Pinned to the end of the bar so it sits in the same place on
              every page, back button or not. */}
          <LanguageToggle variant="compact" className="app-main__language" />
          {/* Next to the language picker because both are app-level controls
              rather than anything to do with the page being looked at. */}
          <ReloadAppButton />
          <NotificationCenter />
        </div>
        {children}
      </main>
      <BottomNav activePage={activePage} onNavigate={onNavigate} />
    </div>
  )
}

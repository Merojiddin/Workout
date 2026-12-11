import type { ComponentPropsWithoutRef } from 'react'
import type { PageId } from '../types/navigation'

interface PageLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'onClick'> {
  page: PageId
  onNavigate: (page: PageId) => void
}

/** Keep the browser's open-in-new-tab, copy-link and bookmark actions available. */
export function PageLink({ page, onNavigate, ...props }: PageLinkProps) {
  return (
    <a
      {...props}
      href={`#/${page}`}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onNavigate(page)
      }}
    />
  )
}

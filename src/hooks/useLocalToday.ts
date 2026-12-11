import { useEffect, useState } from 'react'

/** Refresh the calendar when a tab stays open overnight or returns from sleep. */
export function useLocalToday(): Date {
  const [today, setToday] = useState(() => new Date())
  useEffect(() => {
    let timer: number
    function refresh() {
      const now = new Date()
      setToday((previous) => previous.toDateString() === now.toDateString() ? previous : now)
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      window.clearTimeout(timer)
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime())
    }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  return today
}

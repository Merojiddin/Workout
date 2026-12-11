import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  Dumbbell,
  Library,
  MoreHorizontal,
  NotebookPen,
  Settings,
  Timer,
  Utensils,
} from 'lucide-react'
import type { NavItem, PageId } from '../types/navigation'
import type { MessageKey } from '../i18n'

/** Main tabs. The sidebar also links directly to the weekly plan and exercise library. */
export const navigationItems: NavItem[] = [
  {
    id: 'today-workout',
    icon: Dumbbell,
    labelKey: 'nav.todayWorkout',
    shortLabelKey: 'nav.todayWorkoutShort',
  },
  { id: 'progress', icon: BarChart3, labelKey: 'nav.progress' },
  { id: 'nutrition', icon: Utensils, labelKey: 'nav.nutrition' },
  { id: 'more', icon: MoreHorizontal, labelKey: 'nav.more' },
]

/** Pages listed on the More screen, in the order they appear. */
export const moreNavigationItems: NavItem[] = [
  {
    id: 'guided-workouts',
    icon: Timer,
    labelKey: 'nav.guidedWorkouts',
    descriptionKey: 'nav.guidedWorkoutsDescription',
  },
  {
    id: 'weekly-plan',
    icon: CalendarDays,
    labelKey: 'nav.weeklyPlan',
    descriptionKey: 'nav.weeklyPlanDescription',
  },
  {
    id: 'exercise-library',
    icon: Library,
    labelKey: 'nav.exerciseLibrary',
    descriptionKey: 'nav.exerciseLibraryDescription',
  },
  {
    id: 'weekly-review',
    icon: ClipboardCheck,
    labelKey: 'nav.weeklyReview',
    descriptionKey: 'nav.weeklyReviewDescription',
  },
  {
    id: 'body-check-in',
    icon: NotebookPen,
    labelKey: 'nav.bodyCheckIn',
    descriptionKey: 'nav.bodyCheckInDescription',
  },
  {
    id: 'settings',
    icon: Settings,
    labelKey: 'nav.settings',
    descriptionKey: 'nav.settingsDescription',
  },
]

const trainingShortcuts = moreNavigationItems.filter(
  (item) => item.id === 'weekly-plan' || item.id === 'exercise-library',
)
export const desktopNavigationItems = [
  navigationItems[0],
  ...trainingShortcuts,
  ...navigationItems.slice(1),
]

export const pageLabels = new Map<PageId, MessageKey>([
  ...[...navigationItems, ...moreNavigationItems].map(
    (item) => [item.id, item.labelKey] as const,
  ),
  ['profile', 'nav.profile'],
  ['privacy', 'privacy.title'],
  ['disclaimer', 'disclaimer.title'],
  ['pre-deploy-checklist', 'checklist.title'],
])

export function currentNavItem(page: PageId, item: PageId, menu: NavItem[]) {
  if (page === item) return 'page'
  if (item === 'more' && page !== 'profile' && !menu.some((entry) => entry.id === page)) {
    return 'location'
  }
  return undefined
}

import { t } from '../i18n/t'
import type { WorkoutProgram } from '../types/workoutProgram'

export type CycleWeek = 1 | 2
type Schedule = Pick<WorkoutProgram, 'cycleWeeks'> & { installedAt?: string | null }
const weekdayKeys = ['day.1', 'day.2', 'day.3', 'day.4', 'day.5', 'day.6', 'day.7'] as const

// Local calendar Mondays advance by seven dates even across daylight saving.
function mondayStamp(date: Date): number {
  const offset = (date.getDay() + 6) % 7
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - offset)
}

export function weeksSinceStart(installedAt: string | null | undefined, date: Date): number {
  if (!installedAt) return 0
  const difference = mondayStamp(date) - mondayStamp(new Date(installedAt))
  return Number.isFinite(difference) ? Math.max(0, difference / (7 * 86400000)) : 0
}

export function getCycleWeek(schedule: Schedule, date = new Date()): CycleWeek {
  return schedule.cycleWeeks === 2 && weeksSinceStart(schedule.installedAt, date) % 2 === 1 ? 2 : 1
}

export function getDaysForCycleWeek<T extends { day: number }>(
  program: { days: T[]; cycleWeeks?: CycleWeek },
  week: CycleWeek,
): T[] {
  if (program.cycleWeeks !== 2) return program.days
  const start = (week - 1) * 7
  return program.days.filter((day) => day.day > start && day.day <= start + 7)
    .sort((left, right) => left.day - right.day)
}

export function getScheduledWeekDays<T extends { day: number }>(
  program: Schedule & { days: T[] },
  date = new Date(),
): T[] {
  return getDaysForCycleWeek(program, getCycleWeek(program, date))
}

export function getCycleWeekLabel(week: CycleWeek): string {
  return t(week === 1 ? 'plan.weekA' : 'plan.weekB')
}

export function getScheduleDayLabel(day: number, cycleWeeks?: CycleWeek): string {
  if (cycleWeeks !== 2 || day < 1 || day > 14) return t('workout.dayNumber', { day })
  return t('plan.cycleDay', {
    week: getCycleWeekLabel(day <= 7 ? 1 : 2),
    weekday: t(weekdayKeys[(day - 1) % 7]),
  })
}

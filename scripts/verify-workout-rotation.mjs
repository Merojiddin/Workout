import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'vite'

process.env.TZ = 'America/New_York'
const records = new Map()
globalThis.window = Object.assign(new EventTarget(), {
  navigator: { language: 'en' },
  localStorage: {
    getItem: (key) => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, String(value)),
    removeItem: (key) => records.delete(key),
  },
})
const server = await createServer({
  configFile: false, envDir: false, appType: 'custom', logLevel: 'silent',
  server: { middlewareMode: true },
})
const load = (path) => server.ssrLoadModule('/src/' + path)

try {
  const prompts = await load('utils/userWorkoutPrograms.ts')
  const schedule = await load('utils/workoutSchedule.ts')
  const settings = await load('utils/settingsUtils.js')
  const active = await load('utils/activeWorkoutProgram.ts')
  const review = await load('utils/weeklyReviewUtils.js')
  const library = await load('utils/workoutProgramLibrary.ts')
  const manager = await load('utils/workoutProgramManager.ts')
  const storage = await load('utils/storageUtils.js')
  const reminders = await load('utils/reminderUtils.js')
  const live = await load('utils/liveWorkoutUtils.ts')
  const { buildWorkoutPlanExportData } = await load('utils/exportUtils.js')
  const { setLanguage } = await load('i18n/store.ts')
  const sample = JSON.parse(await readFile(new URL('../public/programs/two-week-gym.json', import.meta.url), 'utf8'))
  const parse = (value) => prompts.parseWorkoutProgramInput(JSON.stringify(value))
  const parsed = parse(sample)
  assert.equal(parsed.success, true, parsed.errors.join('\n'))
  assert.deepEqual(parsed.warnings, [], 'All sample movements must match the built-in library.')
  for (const invalid of [
    { ...sample, cycleWeeks: '2' },
    { ...sample, cycleWeeks: 3 },
    { ...sample, normalWeeklyDays: 14 },
    { ...sample, days: sample.days.slice(0, 7) },
    { ...sample, days: [...sample.days.slice(0, 13), sample.days[0]] },
    { ...sample, days: [...sample.days.slice(0, 13), { ...sample.days[13], day: 15 }] },
  ]) assert.equal(parse(invalid).success, false)
  assert.equal(parse({ ...sample, normalWeeklyDays: 7 }).success, true)
  assert.match(parse({ ...sample, cycleWeeks: undefined }).warnings.join(' '), /cycleWeeks/)

  for (const lang of ['en', 'vi']) {
    setLanguage(lang)
    for (const destination of ['home', 'gym', 'both']) {
      for (const cycleWeeks of [1, 2]) {
        const text = prompts.buildProgramAuthoringPrompt({ equipment: ['Test bands'] }, { destination, cycleWeeks })
        assert.ok(text.includes('"cycleWeeks": ' + cycleWeeks))
        assert.ok(text.includes(JSON.stringify(destination === 'both' ? ['home', 'gym'] : [destination])))
        assert.ok(text.includes('Test bands') && text.includes('seated-leg-curl'))
        assert.equal(text.includes('8–14'), cycleWeeks === 2)
        assert.doesNotMatch(text, /\{(today|schedule|locations|equipmentBrief|aboutMe|exerciseIds)\}/)
      }
    }
  }
  assert.match(schedule.getScheduleDayLabel(8, 2), /Tuần B/)
  setLanguage('en')

  const installedAt = new Date('2026-03-06T19:15:00').toISOString()
  const program = { ...sample, installedAt, durationWeeks: 2, days: [...sample.days].reverse() }
  const scheduled = (p, when) => settings.getWorkoutForDate(new Date(when), p.days, p)
  assert.equal(scheduled(program, '2026-03-06T19:15:00').day, 5)
  assert.equal(scheduled(program, '2026-03-08T23:59:59').day, 7)
  assert.equal(scheduled(program, '2026-03-09T00:00:00').day, 8)
  assert.equal(scheduled(program, '2026-03-15T23:59:59').day, 14)
  assert.equal(scheduled(program, '2026-03-16T00:00:00').day, 1)
  assert.equal(scheduled(program, '2026-03-23T12:00:00').day, 8, 'Rotation outlasts the training block.')
  assert.equal(scheduled({ ...program, installedAt: '2026-12-31T14:00:00' }, '2027-01-04T00:00:00').day, 8)
  const weekB = new Date('2026-03-09T18:00:00')
  assert.deepEqual(schedule.getScheduledWeekDays(program, weekB).map((day) => day.day), [8,9,10,11,12,13,14])
  assert.equal(scheduled({ ...program, cycleWeeks: undefined }, weekB).day, 1)
  const shortPlan = { days: sample.days.slice(0, 3) }
  assert.equal(scheduled(shortPlan, '2026-03-12T12:00:00').day, 1)

  const uneven = { ...program, days: program.days.map((day) => day.day === 10 ? { ...sample.days[1], day: 10 } : day) }
  assert.equal(active.getWeeklyWorkoutTarget(uneven, weekB), 2)
  assert.equal(active.getWeeklyWorkoutTarget(uneven, new Date(installedAt)), 3)
  const logs = [8, 1].map((day) => ({ completed: true, workoutDayId: day, programId: sample.id }))
  const summary = review.getWorkoutCompletionSummary([...logs, { completed: true, workoutDayId: 12, programId: 'other' }],
    { ...uneven, programId: sample.id }, weekB)
  assert.equal(summary.targetWorkouts, 2)
  assert.equal(summary.scheduledCompletedWorkouts, 1)
  assert.match(summary.missedWorkoutDays[0], /Week B · Friday/)
  const chest = review.getMuscleVolumeSummary([], uneven, { weekStart: weekB }).find((row) => row.muscle === 'Chest')
  assert.equal(chest.targetSets, 6)
  const overnight = { date: '2026-03-08', finishedAt: '2026-03-09T00:05:00' }
  const previous = review.getWeekRange(new Date(installedAt))
  assert.deepEqual(review.getSessionsForWeek([overnight], previous.start, previous.end), [overnight])

  storage.setStorageNamespace('rotation-account')
  const save = (p) => prompts.saveUserWorkoutProgram(parse(p).program).program
  const choose = async (p) => assert.equal((await library.selectWorkoutProgram(p, 'gym', null)).success, true)
  const rotating = save(sample)
  await choose(rotating)
  assert.ok(manager.setInstalledWorkoutProgram({ ...rotating, installedAt }).success)
  const following = active.getActiveWorkoutProgram()
  assert.equal(following.cycleWeeks, 2)
  const workoutReminder = reminders.getInAppReminders(weekB).find((item) => item.type === 'workout')
  assert.match(workoutReminder.message, /Week B · Monday/)
  assert.ok(!reminders.getInAppReminders(new Date('2026-03-10T18:00:00')).some((item) => item.type === 'workout'))
  const dayB = scheduled(following, weekB)
  const session = live.createActiveWorkoutSession(dayB, { programId: sample.id, programVersion: sample.version })
  assert.equal(session.workoutDayId, 8)
  assert.ok(session.exercises.some((exercise) => exercise.exerciseId === 'lying-leg-curl'))
  const completed = live.completeActiveWorkoutSession(session)
  assert.ok(completed.saved)
  const history = storage.safeGetJSON('workoutSessions', [])
  assert.equal(history[0].workoutDayId, 8)
  const edited = following.days.map((day) => day.day === 8 ? { ...day, name: 'My edited B Monday' } : day)
  assert.ok(settings.saveCustomWorkoutPlanSafely(edited).success)
  await choose(save({ ...sample, id: 'weekly-example', cycleWeeks: 1, days: sample.days.slice(0, 7) }))
  await choose(rotating)
  const restored = active.getActiveWorkoutProgram()
  assert.equal(restored.installedAt, installedAt)
  assert.equal(scheduled(restored, weekB).name, 'My edited B Monday')
  const exported = buildWorkoutPlanExportData(restored)
  assert.equal(parse(exported).program.cycleWeeks, 2)
  assert.deepEqual(exported.trainingLocations, ['gym'])
  assert.deepEqual(exported.rules.progression, sample.rules.progression)
  const backup = manager.createWorkoutPlanBackup(restored.days, 'Rotation test').data
  assert.equal(backup.previousProgram.installedAt, installedAt)
  assert.ok(manager.restoreWorkoutPlanBackup(backup.id).success)
  assert.equal(active.getActiveWorkoutProgram().installedAt, installedAt)
  assert.deepEqual(storage.safeGetJSON('workoutSessions', []), history)
  storage.setStorageNamespace('separate-account')
  assert.equal(active.getActiveWorkoutProgram().source, 'none')
  assert.deepEqual(storage.safeGetJSON('workoutSessions', []), [])
  console.log('Passed bilingual prompts, two-week import, rotation, weekly targets, reminders, session IDs, export, restored edits and account isolation.')
} finally {
  await server.close()
}

import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Keep all program and workout writes in a fresh, in-memory browser store.
const values = new Map()
globalThis.window = Object.assign(new EventTarget(), {
  navigator: { language: 'en' },
  localStorage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  },
})

const server = await createServer({
  configFile: false, envDir: false, appType: 'custom', logLevel: 'silent',
  server: { middlewareMode: true },
})

try {
  const { createStarterWorkout } = await server.ssrLoadModule('/src/data/starterWorkout.ts')
  const { exerciseLibrary } = await server.ssrLoadModule('/src/data/exerciseLibrary.ts')
  const { validateWorkoutProgram } = await server.ssrLoadModule('/src/utils/workoutProgramValidation.ts')
  const { getWorkoutPrograms } = await server.ssrLoadModule('/src/data/workoutProgramRegistry.ts')
  const starter = createStarterWorkout()
  const validation = validateWorkoutProgram(starter, {
    requireKnownExercises: true,
    knownExerciseIds: new Set(exerciseLibrary.map((item) => item.id)),
  })
  assert.equal(validation.valid, true, validation.errors.join('\n'))
  assert.deepEqual(starter.trainingLocations, ['home', 'gym'])
  assert.ok(starter.days.some((day) => day.exercises.length > 0))
  assert.deepEqual(getWorkoutPrograms(), [], 'Previewing the starter must leave the catalog empty.')
  assert.equal(values.size, 0, 'Previewing the starter must not write a plan or settings.')

  const { buildExerciseSearchIndex, searchLibraryExercises, needsNoEquipment } =
    await server.ssrLoadModule('/src/utils/exerciseLibrarySearch.ts')
  function movement(id, name, equipment) {
    return { id, name, equipment, category: 'Chest', difficulty: 'Beginner',
      primaryMuscles: ['Chest'], secondaryMuscles: [], formCue: '' }
  }
  const movements = [
    movement('floor', 'Push-up', ['Bodyweight']),
    movement('bench', 'Bench movement', ['Bodyweight', 'Bench']),
    movement('pair', 'Paired press', ['Dumbbells']),
    movement('bar', 'Bar press', ['Barbell']),
  ]
  const index = buildExerciseSearchIndex(movements)
  const matches = (query) => searchLibraryExercises(index, query).map((item) => item.id)
  assert.deepEqual(matches('Push-up'), ['floor'])
  assert.deepEqual(matches('CHỐNG ĐẨY'), ['floor'])
  assert.deepEqual(matches('chong day'), ['floor'])
  assert.deepEqual(matches('tạ đơn'), ['pair'])
  assert.deepEqual(matches('tạ đòn'), ['bar'])
  assert.deepEqual(matches('ta don'), ['pair', 'bar'])
  assert.deepEqual(matches('khong dung cu'), ['floor'])
  assert.deepEqual(movements.filter(needsNoEquipment).map((item) => item.id), ['floor'])

  const live = await server.ssrLoadModule('/src/utils/liveWorkoutUtils.ts')
  let session = live.createActiveWorkoutSession({ day: 1, name: 'Fixture workout', exercises: [
    { id: 'row', name: 'Row', sets: 2, repRange: '8-10' },
    { id: 'hold', name: 'Hold', sets: 1, duration: '30 seconds' },
  ] })
  const first = { currentExerciseIndex: 0, currentSetIndex: 0 }
  const second = { currentExerciseIndex: 0, currentSetIndex: 1 }
  const last = { currentExerciseIndex: 1, currentSetIndex: 0 }
  assert.deepEqual(live.getNextUnfinishedSet(session), second)
  session = live.updateActiveSet(session, 0, 0, { reps: 8, weightKg: 12.25 })
  session = live.updateActiveSet({ ...session, ...last }, 1, 0, { timeSeconds: 32 })
  assert.deepEqual(live.getNextUnfinishedSet(session), second, 'Return to the skipped set.')
  assert.equal(live.countRemainingExercises(session.exercises, 0), 0)
  live.saveActiveWorkoutSession({ ...session, ...second })
  const resumed = live.getActiveWorkoutSession()
  assert.equal(resumed.currentSetIndex, 1)
  assert.equal(resumed.exercises[0].sets[0].weightKg, 12.25)
  assert.equal(resumed.exercises[1].sets[0].timeSeconds, 32)
  assert.equal(live.getNextUnfinishedSet(resumed), null, 'The current set is the last unfinished set.')
  assert.deepEqual(live.getNextUnfinishedSet({ ...resumed, ...first }), second, 'Revisiting a logged set must keep the unfinished one reachable.')
  const completed = live.updateActiveSet(resumed, 0, 1, { completedAt: '2026-07-06T12:00:00Z' })
  assert.equal(live.getDoneSetsCount(completed), 3, 'A set with no numbers can still be completed.')

  const { getWeeklyCompletion } = await server.ssrLoadModule('/src/utils/progressUtils.ts')
  const week = new Date('2026-07-06T12:00:00')
  const sessions = [
    { date: '2026-07-06', sessionType: 'scheduled' },
    { date: '2026-07-07', sessionType: 'standalone', standaloneWorkoutId: 'guided:fixture' },
    { date: '2026-07-08', sessionType: 'standalone' },
    { date: '2026-07-08', sessionType: 'standalone' },
    { date: '2026-07-12', finishedAt: '2026-07-13T00:10:00' },
  ].map((entry) => ({ completed: true, exercises: [], ...entry }))
  assert.deepEqual(getWeeklyCompletion(sessions, week).map((day) => day.completed),
    [1, 0, 0, 0, 0, 0, 1], 'Scheduled completion excludes standalone and guided workouts.')
  assert.deepEqual(getWeeklyCompletion(sessions, week, { includeStandalone: true }).map((day) => day.completed),
    [1, 1, 1, 0, 0, 0, 1], 'Progress counts each recorded training day once, including an overnight workout.')

  const { readLastSignedInUser, rememberSignedInUser } =
    await server.ssrLoadModule('/src/utils/lastSignedInUser.ts')
  const account = { id: 'old-account', email: 'member@example.invalid' }
  rememberSignedInUser(account)
  values.set('sb-old-auth-token', JSON.stringify({ user: account }))
  assert.deepEqual(readLastSignedInUser('sb-old-auth-token'), account)
  assert.equal(readLastSignedInUser('sb-new-auth-token'), null, 'A replacement project cannot restore the previous account.')
  values.set('sb-new-auth-token', JSON.stringify({ user: { id: 'new-account' } }))
  assert.equal(readLastSignedInUser('sb-new-auth-token'), null, 'A remembered account must match the current session.')

  console.log('Passed starter preview, bilingual exercise search, set navigation, weekly training days and project-specific account restore.')
} finally {
  await server.close()
}

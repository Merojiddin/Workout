# Workout OS project map

Last updated: 2026-12-11. Read this before changing the app; update it in the same change whenever a page, feature, data flow, persistence format, or verification command changes.

## Application overview

Workout OS is a React 19 + TypeScript/JavaScript single-page app built with Vite. It supports local use and signed-in Supabase accounts, English/Vietnamese, offline persistence, and PWA installation. React renders the page named in the URL fragment (for example, `#/exercise-library`). A bare URL opens Today’s Workout. Authentication, program selection and profile setup run before the requested page opens.

```mermaid
flowchart TD
  Entry[main.tsx: providers and PWA] --> App[App.tsx: authentication and navigation]
  App --> Setup[ProgramSetup then ProfileSetup]
  App --> Layout[Layout: sidebar, bottom navigation, page content]
  Layout --> Today[TodayWorkout: plan, workout session, cardio]
  Layout --> Other[Nutrition, Progress, Profile, More pages]
  Today --> Plan[Active program and saved workout days]
  Other --> Services[Feature services]
  Plan --> Storage[Per-account localStorage]
  Services --> Storage
  Services --> Cloud[Supabase tables and photo storage]
  Cloud --> Sync[syncService and offline queue]
  Sync --> Storage
```

## Where to find things

| Area | Main files | Responsibility |
| --- | --- | --- |
| Entry and app shell | `src/main.tsx`, `src/App.tsx`, `src/components/Layout.tsx` | Providers, PWA, onboarding gates, lazy pages, page titles and focus, and cloud hydration. |
| Navigation | `src/hooks/usePageNavigation.ts`, `src/data/navigation.ts`, `src/components/PageLink.tsx`, `Sidebar.tsx`, `BottomNav.tsx`, `src/pages/More.tsx` | Page IDs and links, browser Back/Forward and reload, active section, desktop shortcuts and mobile tabs. Only page IDs are encoded in the URL. |
| Account access | `src/lib/supabaseClient.js`, `src/context/AuthContext.jsx`, `src/components/ProtectedRoute.jsx`, `PasswordField.jsx`, `SignOutButton.tsx`, `src/utils/authErrors.js`, `src/utils/browserPassword.js`, authentication pages | Session verification, account-specific storage, sign-in, registration, recovery, password visibility, browser password-manager integration and device sign-out. |
| Main workout | `src/pages/TodayWorkout.tsx`, `src/utils/liveWorkoutUtils.ts`, `src/hooks/useLiveTimer.ts`, `src/components/OptionalSetLog.tsx`, `Live*.tsx` | Workout/day selection, session resume, set inputs, work/rest timers and completion in any set order. |
| Workout definitions | `src/types/workoutProgram.ts`, `src/data/workoutPlan.ts`, `src/data/workoutProgramRegistry.ts` | Program/day/exercise types and validated registry. No training program is installed by default. |
| Program import and management | `src/pages/ProgramSetup.tsx`, `src/data/starterWorkout.ts`, `src/components/CopyProgramPrompt.tsx`, `WorkoutProgramManager.tsx`, `src/utils/userWorkoutPrograms.ts`, `src/utils/workoutProgramValidation.ts` | Opt-in bodyweight starter, file/paste import, prompt copying, validation and installation into the personal program catalog. |
| Location plan library | `src/components/WorkoutPlanPicker.tsx`, `src/utils/workoutProgramLibrary.ts` | Immediate local Home/Gym selection, remembered choices, additive upload, per-program edited days and start dates, durable background sync bundle. Main page lazily loads the shared `PasteProgramPanel`. |
| Active plan | `src/utils/activeWorkoutProgram.ts`, `src/utils/workoutProgramManager.ts`, `src/services/workoutProgramService.ts` | Resolve active metadata/days; local/cloud install, rollback and bounded backups. |
| Workout selection | `src/utils/workoutSelectionUtils.ts`, `src/utils/exerciseSwapOptions.ts` | Home/Gym exercise alternatives, progression targets, exercise substitutions. |
| Calendar rotation | `src/utils/workoutSchedule.ts`, `src/hooks/useLocalToday.ts` | Resolve Week A/B by local calendar Monday, select a week's days and label them for Today, plan previews, print, reminders and review. Refresh open pages at midnight and on return. |
| Weekly plan | `src/pages/WeeklyPlan.tsx` | Active program schedule, rules, progression phases, standalone workouts. |
| Exercise library/media | `src/pages/ExerciseLibrary.tsx`, `src/data/exerciseLibrary.ts`, `src/data/exerciseIdentity.ts`, `src/utils/exerciseLibrarySearch.ts`, `src/components/ExerciseDetailModal.tsx`, `ExerciseMedia.tsx` | Exercise identities, bilingual search, equipment filters, accessible guides, active-plan matches, media labels and overrides. |
| Guided/cardio workouts | `src/pages/GuidedWorkouts.tsx`, `src/components/GuidedWorkoutBuilder.tsx`, `src/components/GuidedWorkoutPlayer.tsx`, `src/hooks/useGuidedSession.ts`, `src/hooks/useGuidedTimeline.ts` | Timed workouts, builder/import, saved sessions and player. |
| Guided catalog sync | `src/utils/customGuidedWorkouts.ts`, `src/utils/guidedWorkoutCatalog.ts`, `src/utils/guidedCatalogSync.ts` | Personal guided workouts, hidden built-ins, timestamp merge and deletion tombstones. |
| Nutrition | `src/pages/Nutrition.tsx`, `src/utils/nutritionUtils.ts`, `src/services/nutritionService.js` | Read-only nutrition guidance and program/profile-based targets. The services also support previously saved nutrition logs. |
| Progress and reviews | `src/pages/Progress.tsx`, `src/pages/WeeklyReview.jsx`, `src/components/WorkoutHistory.tsx`, progress/history/review utilities | Expandable per-set history, local training dates, measurements, trends and weekly summaries. Progress counts all training days. Scheduled-plan completion has its own count. |
| Body check-ins | `src/pages/BodyCheckIn.tsx`, check-in components/utilities, `src/services/bodyCheckInService.js`, `src/services/photoService.js` | Measurements and private progress photos. |
| Profile/settings | `src/pages/Profile.tsx`, `src/pages/ProfileSetup.tsx`, `src/pages/Settings.tsx`, `src/utils/settingsUtils.js` | Profile, program management, equipment, preferences, backup/import. |
| Persistence | `src/utils/storageUtils.js`, `src/services/settingsService.js`, feature services | Safe JSON reads/writes, normalization, per-user local data, cloud documents. |
| Sync | `src/services/syncService.js`, `src/utils/offlineSyncQueue.js`, `src/hooks/useAutoSync.js` | Cloud hydration, local-to-cloud transfer, queued writes/retries. |
| Localization | `src/i18n/index.tsx`, `src/i18n/t.ts`, `src/i18n/locales/en/*`, `src/i18n/locales/vi/*`, `src/i18n/exercises/*` | Typed UI messages and exercise translations. Add UI copy in both languages. |
| Styling | `src/index.css`, `src/App.css` | Global theme and responsive shell. First-run setup, exercise library, exercise details and workout history also have colocated feature stylesheets. |
| Printing | `src/print/*`, `src/utils/printUtils.js` | Printable plan, body progress and weekly review. |
| Deployment | `vite.config.ts`, `vercel.json`, `supabase/schema.sql`, `supabase/migrations/*`, `supabase/storage.sql` | Build/PWA, hosting, database schema and account isolation policies. |

## Program data flow

1. File or pasted JSON is parsed/repaired/validated by `userWorkoutPrograms.ts`. Upload forms offer Home, Gym, or both. `trainingLocations` is optional on program JSON; legacy programs without it appear in both lists.
2. Definitions are stored in `userWorkoutPrograms`; the registry combines these with accepted build-time JSON. Only an ignored authoring template currently ships in `src/data/workout-programs/`. Uploading always adds a choice; duplicate ID/version imports get a unique `-copy-N` ID and copy name. First-run setup creates and selects a personal copy of the chosen starter or import. Previewing either leaves the catalog untouched. The starter uses the existing program format and supports both locations.
3. `WorkoutPlanPicker` shows Home/Gym and the matching plan choices. Location changes select the remembered valid program, then a matching installed program, then the first available option. Empty locations offer Add plan. Today re-reads the active program and resets its day preview after a selection. The session card shows the start action, exercise count, sets and duration. Available alternate days or cardio sessions can be selected below the start action.
4. `selectWorkoutProgram` uses the verified local installation transaction with `selectionLocation` for both local and signed-in accounts. It snapshots outgoing edits, restores incoming edits and original start date, then updates `customWorkoutPlan` and `installedWorkoutProgram` immediately, without waiting for network requests. Signed-in choices also update local manager metadata and persist a `workoutProgramSelection` queue bundle; if queue storage fails, local changes roll back. `activeWorkoutProgram.ts` remains the common resolver. Unfinished workouts block selection changes.
5. `userProfileSettings.workoutProgramLibrary` stores `{ version: 1, selections: { home?: {id, version}, gym?: {id, version} }, plans: [{ id, version, installedAt, days }] }`. Location is remembered in `workoutDisplay.trainingLocation`. Snapshots are not limited by the separate rolling-backup count. Legacy custom-only days are saved as a recoverable personal program before switching away.
6. Cloud mode stores the plan in `custom_workout_plans.plan`, definitions (including locations) in `user_workout_programs.programs`, and library/selection/install/backup metadata within `user_settings.settings`. No SQL migration is required. Normal selection works offline and syncs in the background; the strict online installer/restore/dismiss functions remain for explicit cloud operations and are blocked while selection sync is pending.
7. `TodayWorkout` resolves exercise alternatives within the selected location/program, creates an independent active session with that program's identity, then saves completed history. Saving a set reads the displayed values, preserves a previous completion timestamp and advances to another unfinished set. Rest uses the exercise just completed. History survives plan switches and is readable from Progress.
8. The active catalog definition cannot be deleted from the manager. A deleted inactive remembered choice falls back to an available program on the next location change. Profile edits retain fresh library metadata; ordinary data import/export excludes library snapshots and preserves the current library.
9. The queue bundle is `{ id: 'workoutProgramSelection', value: { plan, programs, installedProgram, library, trainingLocation } }`. New choices replace pending/failed selection revisions using fresh queue IDs. A single worker per account uploads catalog, plan, and merged settings, rechecking the revision and account between requests. Success never rewrites local selection. Failed uploads retain the whole bundle for retry; queue changes and reconnects trigger background work.
10. Cloud hydration captures the local program documents before fetching and skips stale responses when a selection or related queued change intervenes. Settings, days, and definitions are read together and applied without yielding. Acknowledging a background upload leaves the current page mounted so an active timer or form stays open. Empty-location browsing uses the same sync lane, and profile/plan/catalog saves made during selection sync join that lane; queued settings preserve the latest local program metadata.
11. A signed-in device with no local plan checks the account’s program documents before enabling first-run installation. An unsuccessful check offers a retry and retries on reconnect. The check runs ahead of background history and media downloads. Devices with a cached plan can open it immediately, including offline. Clearing local data invalidates outstanding downloads. A signed-in user can then choose **Load account plans** to retrieve them again.
12. A program definition can declare `cycleWeeks: 2` with unique calendar days 1–14 in a flat array. Days 1–7 are Week A and days 8–14 are Week B. The original per-plan `installedAt` anchors Week A to the local Monday of first selection. Rotation continues across phase boundaries and after `durationWeeks`. Day IDs in edited plans, active sessions and history cover both weeks. Local backups include optional `previousProgram.installedAt`, as cloud backups already do. Older local backups can recover the start date from the saved library entry. Omitting `cycleWeeks` preserves weekly scheduling, including shorter legacy plans.

## Persistence rules for future changes

- Use logical keys through `storageUtils.js`. Signed-in data uses `u:<userId>:<key>`; never copy another namespace into a new account.
- Supabase keeps its existing `sb-<project-ref>-auth-token` session key. The separate `lastSignedInUser` record holds the last verified account ID and email. Offline startup restores that identity only when the configured project’s stored session contains the same user ID. Device sign-out requests local-scope revocation. If the service is unreachable, the app can clear that account’s session, SDK companion keys and remembered identity from this browser. Other tabs observe that removal. Workout records stay in the account namespace.
- Preserve existing program definitions, workout history, current plan edits, and program start dates when adding or selecting another plan.
- Reuse the existing cloud documents and offline queue where possible; account for cloud hydration and local rollback rather than only updating component state.
- Installed program metadata, editable days, and the registry definition are separate concepts. Consumers must agree on the selected program.
- Treat guided workouts as a separate catalog from lifting programs; guided workouts already sync across devices despite older documentation claiming otherwise.
- Do not print `.env` secrets or use real account data as test fixtures.

## Verification and references

- `npm run build`: TypeScript plus production/PWA build.
- `npm run lint`: Oxlint.
- `npm run verify:plan-reset`: program/day baseline and persistence regression harness.
- `npm run verify:v2.1`: reference program and workout behavior verification.
- `npm run verify:usability` checks starter validity and opt-in installation, English/Vietnamese search, equipment filters, out-of-order sets, training-day counts and account restoration after a Supabase project change.
- `npm run verify:rotation` checks both prompt languages and locations, the downloadable gym plan, validation, Monday and daylight-saving boundaries, weekly counts, history, exports, plan switching and account isolation.
- `npm run verify:plan-library`: additive and duplicate imports, Home/Gym selections, legacy migration, edited-plan/start-date preservation, reload, namespace isolation, active-workout protection, storage rollback, and mocked cloud transactions/rollback.
- `npm run verify:fast-switch`: selection with offline/blocked network, durable coalescing, queue-write rollback, slow in-flight requests, retries, stale hydration, queued settings, account changes, first-run recovery and downloads returning after a device wipe. Uses a mocked Supabase boundary.
- `npm run dev -- --host 127.0.0.1 --port 5199` starts the normal preview and reads the project's Vite environment. With both public Supabase settings present, a fresh browser opens the sign-in form. To check logout, use Profile or setup, verify a second tab returns to sign-in, and reload. Repeat with the auth service unreachable to exercise device-only credential removal.
- `npm run dev -- --config vite.verify.config.ts` runs a local-mode browser preview on port 5199 with project env-file loading and the service worker disabled. Use a fresh browser context for onboarding, session resume, page history, both languages and mobile/desktop layout checks.
- On a fresh linked Supabase project, apply `supabase/schema.sql` and `supabase/storage.sql` through `supabase db query --linked --file <file>`, then run `supabase db push --linked` to record the existing migrations. Run `supabase/verify.sql` in the SQL Editor to check the nine protected tables, private bucket and storage policies.
- Program JSON schema/authoring: `docs/adding-workout-programs.md` and `src/data/workout-programs/_template.example.json`.
- Deployment/account checks: `docs/deployment.md`, `docs/multi-user-setup.md`, `docs/production-test-plan.md`, `docs/security-checklist.md`.

## Map maintenance checklist

For every future update, read the affected section first, then update the file map and data flow for actual changes, record new storage fields/migrations and verification commands, and adjust the date. Keep this document about the current implementation; mark planned work clearly and remove obsolete descriptions once delivered.

## Update notes

- 2026-12-11: Project maintenance now includes committing each tested website update, pushing to the tracked branch, and verifying the commit on GitHub.

- 2026-12-11: The AI prompt offers a two-week rotation or one repeated week and uses the import form's location. The optional gym example has three full-body sessions per week. Today identifies scheduled recovery days and follows the current week. Weekly Plan can preview and print either week independently. Weekly Review counts the selected week's sessions and targets, including workouts that finish after midnight. Calendar rest days with no exercises skip the workout reminder.

- 2026-12-11: Login, registration and password reset have independent show/hide controls and named form fields for browser autofill. Successful password login, registration with a session and password changes offer the verified credentials to the browser’s password manager where supported. Saving is governed by the browser. To verify, toggle each field with a sample value, submit a failing login, then sign in successfully and accept the browser’s Save prompt. Log out and check autofill on the same origin.

- 2026-12-11: Connected Vercel production and local development to a fresh Workout OS project under Fitness Club. Email/password signup starts a session immediately. The schema grants authenticated users the four CRUD operations on nine RLS-protected tables. A private bucket holds progress photos. To check deployment, register with a test account, select a starter, run Settings → Cloud Sync → Run Health Check, then log out and sign back in from a clean browser. Existing device records stay under their original user IDs.

- 2026-12-11: Signed-in users can log out from Profile, Settings, onboarding, plan-loading screens and password recovery. Logout returns to the sign-in form and can complete on the device during an outage. Login, signup and password forms explain connection failures in English and Vietnamese.

- 2026-12-11: Added an optional three-movement starter and a separate clipboard fallback for program import. Profile setup merges only edited fields, validates weight ranges and reports failed saves. Improved live set logging, exercise discovery, session history and navigation across screen sizes. Workout programs, profile settings and session history continue to use the existing account-scoped storage formats.

- 2026-09-24: Moved the temporary HSK writing worksheet into the independent `/Users/merojiddin/Desktop/Hsk4Writing` project. Removed its entry, build/hosting integration, and verification script from Workout OS; workout behavior and storage are unchanged.

- 2026-09-23: Added Home/Gym plan collections, remembered selection, shared additive upload UI, duplicate import copies, and per-program edit/start-date preservation. Added library regression script. This map was first created after read-only exploration and before application code edits; `AGENTS.md` requires maintaining it during future work.
- 2026-09-23: Removed cloud round trips from normal plan selection. Added durable background sync with revision/account guards, offline selection, and a fast-switch regression harness. First-run setup also selects locally and queues its catalog/plan; cloud backup operations retain their stricter workflow.

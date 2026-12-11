/**
 * The prompt copied to the clipboard for an AI chat to author a program.
 *
 * Only the prose is translated: every JSON key, id and literal value is the
 * schema the parser enforces, so those stay exactly as they are in both
 * languages. `{today}`, `{aboutMe}` and `{exerciseIds}` are filled in at copy
 * time.
 *
 * Both templates ask for bilingual output in one string - "Bench Press (Đẩy
 * ngực nằm)", English first - rather than a parallel translation object. That
 * shape needs no schema change and survives `findLibraryExerciseForWorkout`,
 * whose `normalizeName` strips bracketed text before matching, so a bilingual
 * name still finds its picture and form guide. The fields the app matches on
 * or translates itself (ids, muscleGroup, equipment, focus) stay English-only:
 * a bracket there would land in the muscle-volume labels and the term maps.
 */
export const promptMessages = {
  'prompt.mainGoal': "Main goal",
  'prompt.alsoWorkingOn': "Also working on",
  'prompt.bodyGoal': "Body goal",
  'prompt.experienceLevel': "Experience level",
  'prompt.timePerSession': "Time per session",
  'prompt.height': "Height",
  'prompt.currentWeight': "Current weight",
  'prompt.goalWeight': "Goal weight",
  'prompt.equipment': "Equipment I have",
  'prompt.weakPoint': "Weak point to prioritise",
  'prompt.injuries': "Injuries or limits",
  'prompt.cardio': "Cardio I prefer",
  'prompt.protein': "Protein target",
  'prompt.notSet': "(not set - fill this in or say what to assume)",

  'prompt.scheduleTwo': `Create a repeating Week A / Week B lifting plan. Set "cycleWeeks": 2. In ONE flat "days" array, number all 14 days once. Days 1–7 are Monday–Sunday in A and days 8–14 are Monday–Sunday in B. Week 3 repeats A, week 4 repeats B, and the cycle continues.
Keep the same training and rest weekdays unless I ask for a different split. Keep the main lifts and their IDs consistent so I can compare reps and load. For variety, change one or two accessory exercises per session in B, choosing movements for the same target muscles with the equipment I have. Keep the weekly number of challenging sets per muscle comparable. Use these movements as the actual exercises in days 8–14. Home/Gym alternatives are for equipment swaps.
If I give you one week, preserve its workouts as Week A and use it as the basis for B. If I give you both weeks, preserve their intended differences. Include a short progression rule for the main lifts and tell me to compare each accessory with the last time I did that same exercise.`,
  'prompt.scheduleOne': 'Create one repeating Monday–Sunday week. Set "cycleWeeks": 1 and give exactly seven days numbered 1–7. Keep my existing split if supplied.',
  'prompt.location.home': 'Plan for Home. Use only the home equipment I list, plus bodyweight. If the list is empty, use bodyweight or ask about an essential piece of equipment. Use only the "home" key if you add location alternatives.',
  'prompt.location.gym': 'Plan for the gym. Use equipment I specify for my gym, or common gym equipment if I give no restrictions. My home equipment list applies only to home sessions. Use only the "gym" key if you add location alternatives.',
  'prompt.location.both': 'The same plan must work at Home and Gym. For a movement that needs different equipment, supply usable variants under both "home" and "gym". At home use only the listed equipment or bodyweight. At the gym respect any restrictions I give.',
  'prompt.template': `Create or adapt a lifting program for Workout OS. Use my training days, time, experience, goals, equipment and limitations. If you need my availability or other essential details to write a new plan, ask first. Once ready, return one complete JSON object.

My profile
{aboutMe}

Schedule
{schedule}

Equipment
Set "trainingLocations" to {locations}.
{equipmentBrief}

Workout OS format
Include "id" (ASCII kebab-case), "name", "version", "updatedAt": "{today}", "description", "cycleWeeks": {cycleWeeks}, "trainingLocations" and "days". Use "1.0.0" for a new program. Include "goals" and "benchmarkExerciseIds" for the main lifts. Every day needs "day", "name", "estimatedTime", "focus" and "exercises". Include rest days with "name": "Rest (Nghỉ)", "focus": ["Rest"], "estimatedTime": "0 min", "exercises": []. Use the full day count specified above. If supplied, "normalWeeklyDays" is 7.
Example of one exercise object:
{"id":"glute-bridge","name":"Glute Bridge (Nâng hông nằm)","sets":2,"repRange":"8-12","restSeconds":60,"muscleGroup":"Glutes","equipment":"Bodyweight","formTips":["Drive through your heels. (Đạp gót chân xuống sàn.)"]}
Use a positive whole number for "sets", a nonnegative number for "restSeconds", and exactly one of "repRange" or "duration". Give brief form cues. Use "targetRir" as a string such as "2" for two reps in reserve. Keep exercise IDs unique within a day and reuse the same ID across days for the same exercise. Use required movements as ordinary slots. The app skips slots marked "optional": true by default.
If an exercise has "alternatives", include a nonempty list for every selected location. Each variant needs "id", "name" and "equipment". Include the primary ID among the variants and use distinct IDs within each list. Put the intended default first for each location. An exercise with no alternatives uses its own equipment and targets. Keep rest and warm-ups appropriate to the plan.
Write names, descriptions, goals, cues, rules and other coaching text as English followed by natural Vietnamese in parentheses, e.g. "Bench Press (Đẩy ngực nằm)". Keep IDs, equipment, muscleGroup, focus, repRange, duration, estimatedTime and targetRir in their English or numeric format.

Progression and existing plans
Use "rules": {"progression": ["…"]} for concrete progression advice. For example, once all sets reach the top of the rep range with good form, add the smallest available weight next time. Preserve the supplied plan’s goals, main movements, training days, restrictions and targets. Use its existing "id" and raise the "version" when adapting an exported plan. Include only the workout program in the JSON.
If the source includes progression phases, keep "durationWeeks" as the total training block and use "progressionPhases" for changes in targets across that block. Cover each numbered week exactly once with "weeks", "name", "volumeGuidance", "rirGuidance" and "priorities". The repeating calendar comes from "cycleWeeks". Preserve relevant "rules", "coaching" and "standaloneWorkouts". Only use nutrition or supplement targets supplied by me, and keep proteinMinGrams ≤ proteinDefaultGrams ≤ proteinMaxGrams.

Exercise library IDs
{exerciseIds}
Use a listed ID wherever the movement matches so its guide and history line up. For a new scheduled movement, give it a stable English kebab-case ID. Standalone workouts require library IDs.

My current plan or preferences (optional)
[Paste here]`,

  /**
   * The prompt copied for an AI chat to write guided workouts.
   *
   * Same rules as the program template above: only the prose is translated,
   * and every JSON key, id and literal value stays exactly as the parser
   * expects it. `{movements}` is filled in at copy time with the whole
   * movement catalog, because an id the chat was never shown is an id it
   * cannot reuse - and a step naming a movement this app does not have is a
   * step dropped out of the session.
   */
  'prompt.guidedTemplate': "Write me guided workouts as JSON for my fitness tracker app.\n\nReply with ONLY the JSON - no explanation, no markdown fences.\n\nWHAT ONE IS\nA follow-along session that runs on a timer: get ready, then work, rest, work, rest, and on through a number of rounds. Nothing is logged in reps or weight - every movement is held for a number of seconds.\n\nREQUIRED SHAPE\nOne object, or an array of them. This is the whole schema; there are no other fields:\n[\n  {\n    \"id\": \"short-kebab-case-id\",\n    \"name\": \"Workout name (Tên bài tập)\",\n    \"categoryId\": \"cardio\",\n    \"level\": \"Intermediate\",\n    \"description\": \"One line about the session. (Một câu về buổi tập.)\",\n    \"focus\": [\"Conditioning\", \"Fat loss\"],\n    \"prepareSeconds\": 10,\n    \"rounds\": 3,\n    \"roundRestSeconds\": 30,\n    \"workSeconds\": 30,\n    \"restSeconds\": 10,\n    \"steps\": [\n      { \"exerciseId\": \"jumping-jacks\" },\n      { \"exerciseId\": \"plank\", \"seconds\": 45, \"restSeconds\": 20 }\n    ]\n  }\n]\n\nRULES\n- \"categoryId\" is exactly one of: cardio, abs, posture, mobility.\n- \"level\" is exactly one of: Beginner, Intermediate, Advanced.\n- Every number is a number rather than a string, and every one is whole seconds.\n- \"workSeconds\" and \"restSeconds\" are the session's defaults. Give a step its own \"seconds\" or \"restSeconds\" only where it differs from them.\n- \"rounds\" (1 to 20) is how many times the whole step list runs. \"roundRestSeconds\" is the longer break between rounds, and \"prepareSeconds\" the get-ready countdown before the first movement.\n- Four to twelve movements per workout reads best on the screen; forty is the hard limit.\n- A step may add \"cue\": \"Keep the hips down.\" to replace that movement's own coaching line for this workout only.\n- Never write instructions, muscles, images or videos for a movement. The app already holds all of that: a step is an id and its seconds, nothing more.\n- Do not invent fields. Anything not listed above is ignored.\n\nMOVEMENTS\nEvery \"exerciseId\" must be copied exactly from the list below. An id that is not on it is dropped from the session and reported back to me, so never invent one and never guess at a spelling. The name after the dash is what the movement is called - use it as written if you name a movement in prose. A bracket says what equipment it needs, and \"jumping\" marks the ones where both feet leave the floor: leave those out when I ask for something quiet or low impact.\n\n{movements}\n\nTWO LANGUAGES\nI read this app in English and in Vietnamese, so \"name\" and \"description\" carry both in one string: the English first, then the Vietnamese in round brackets - \"Classic HIIT (HIIT cổ điển)\". Everything else stays English. \"id\", \"categoryId\", \"level\" and \"focus\" are values the app matches on or translates for itself, and the movements are already translated, so a step never needs a second language.\n\nWHAT I WANT\n[SAY WHAT YOU WANT HERE - for example: four 15-minute cardio sessions, no equipment, nothing that jumps, each one a little harder than the last]",
} as const

/** The two first-run screens: adding a program, then the short profile step. */
export const onboardingMessages = {
  'setup.step1': 'Step 1 of 2',
  'setup.step2': 'Step 2 of 2',

  'setup.program.title': 'Choose your first workout',
  'setup.program.subtitle':
    'Start with the short workout below or bring a plan you already follow.',
  'setup.starter.name': 'Bodyweight basics',
  'setup.starter.session': 'Bodyweight strength',
  'setup.starter.description': 'One repeatable workout for home or the gym. You’ll need a sturdy bench or countertop for the push-ups.',
  'setup.starter.target': '2 sets × 5–8 reps',
  'setup.starter.choose': 'Use this starter workout',
  'setup.program.import': 'Import my own plan',
  'setup.program.chooseFile': 'Choose a JSON file',
  'setup.program.loaded': 'Loaded {name}',
  'setup.program.readFailed': 'Could not read "{name}". Try choosing the file again.',
  'setup.program.pasteInstead': 'Or paste your program JSON',
  'setup.program.convert': 'Create or adapt a plan with AI',
  'setup.program.selectPrompt': 'Select and copy this prompt',
  'setup.program.pasteHint':
    'Choose a schedule and copy the prompt into your AI chat. You can add your current plan. Paste the JSON it returns into the field above.',
  'setup.program.copyPrompt': 'Copy AI prompt',
  'setup.program.looksGood': '{name} looks good - {days} days.',
  'setup.program.unusable': 'This program cannot be used yet.',
  'setup.program.offline':
    'You are offline. Reconnect to finish setting up your program.',
  'setup.program.installing': 'Setting up...',
  'setup.program.install': 'Use this program',

  'setup.profile.title': 'A little about you',
  'setup.profile.subtitle':
    'Body Check-in and your printed plan use these to show progress against a goal. Nothing here is shared, and you can change or add it any time in Settings › Profile.',
  'setup.profile.namePlaceholder': 'What should we call you?',
  'setup.profile.height': 'Height',
  'setup.profile.currentWeight': 'Current weight',
  'setup.profile.goalWeightFrom': 'Goal weight from',
  'setup.profile.goalWeightTo': 'Goal weight to',
  'setup.profile.fieldWithUnit': '{label} {unit}',
  'setup.profile.saveAndContinue': 'Save and continue',
  'setup.profile.skip': 'Skip for now',
  'setup.profile.goalRange': 'The upper goal weight must be at least the lower goal weight.',
  'setup.profile.saveFailed': 'Your profile could not be saved on this device. Try again after checking your browser storage.',
} as const

# Multi-user setup (3 accounts)

The normal app shows sign-in when both public Supabase settings are present.
Without them it runs in **local mode**, skips the login screen and saves workouts
in this browser. The verification preview also deliberately skips sign-in.
Use `npm run dev` to test accounts. Login and registration require a reachable
Supabase project.

## 1. Supabase project

1. Create a project at <https://supabase.com> (the free tier is enough for
   three people).
2. Open **SQL Editor** and run, in order:
   - `supabase/schema.sql`
   - `supabase/storage.sql`
3. Open **Project Settings → API** and copy the **Project URL** and the
   **anon / public** key. Never copy the `service_role` key into this app.

## 2. Local environment

Put the two values in `.env.local`:

```
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your anon key>
```

Restart `npm run dev`. The login screen now appears.

## 3. Vercel environment

Add the same two variables in **Vercel → Project → Settings → Environment
Variables** (Production, Preview, and Development), then redeploy. Without
them the deployed app silently stays in local mode with no login.

## 4. Create the three accounts

Each person registers with their own email on the login screen. If you would
rather not have open sign-ups, create the three users in **Supabase →
Authentication → Users** and turn off public sign-ups in
**Authentication → Providers → Email**.

The hosted Workout OS project in Fitness Club uses immediate email/password
signup. Registration starts a session without verifying ownership of the email
address. Accounts from the previous project must register again. Each new
account receives a new user ID and an empty cloud library.

## How accounts stay separated

Local storage is namespaced per user: every key is written as
`u:<userId>:<key>` while someone is signed in. Signing in as a different
account switches the namespace, so one person's history is not merely hidden
from another - it is unreachable through the normal read path, and cannot be
uploaded into the wrong cloud account.

Two consequences worth knowing:

- **Nothing is ever adopted across accounts.** No data is migrated into a new
  namespace, so an account only ever sees what it created itself. A new account
  starts with an empty plan library and chooses a starter or imports a program
  before the app shows a workout.
- **Signing out does not delete anything.** The data stays under that user's
  namespace and comes back when they sign in again.

Each person can safely share one phone, though everyone having their own
device is still the smoother experience.

## Workout programs are per account

On first sign-in an account can choose the optional starter workout or import a
program from a JSON file or pasted text. The selected program is saved under
that account's own namespace and synced to its cloud row.

The exercise **library** is the exception and is shared by everyone: it is
bundled with the app, and uploaded programs are validated against it.

A reference program is kept at `public/programs/research-recomp-boxing-v2.1.json`
and can be downloaded from the running app at `/programs/research-recomp-boxing-v2.1.json`
if you want to re-upload it.

## Password resets

Opening the emailed reset link signs the user in with a temporary recovery
session, and the app then shows the "Choose a new password" screen before
letting them back into the app. For this to work, add your deployed URL under
**Supabase → Authentication → URL Configuration → Redirect URLs**.

Supabase's default sender delivers only to addresses in the project's
organization team. Password resets for other users require a custom SMTP
sender. [Supabase email delivery](https://supabase.com/docs/guides/auth/auth-smtp)

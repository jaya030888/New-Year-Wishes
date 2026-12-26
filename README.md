# Letters from 2026

A private, editorial letter and memory collection built with Next.js, TypeScript, Tailwind and Supabase.

## Architecture

See [docs/architecture.md](docs/architecture.md) for the verified frontend, Next.js API and Supabase flow, plus the current integration status of the separately deployed Render service. The Render backend source is not included in this repository.

## Personal letter boxes

Each registered account receives a unique public address from the Supabase signup trigger. Visitors can send letters without an account; the recipient's inbox remains private to authenticated participants. The existing composer supports templates, stationery, open-when/date locks, songs, hidden final messages, and private photo/audio/video keepsakes. Guest media uses a short-lived, letter-scoped upload capability and the private Supabase Storage bucket.

Apply the updated `supabase-schema.sql` in the Supabase SQL Editor before deploying these changes. It adds guest-media authorization fields, atomic song/hidden-message submission, upload rate-limit support, stricter locked-letter media policies, and permanent usernames. The signup trigger creates the profile and public address.

## Local setup

1. Install Node.js 20.9 or later and npm.
2. Copy `.env.example` to `.env.local` (the local file is already present in this workspace).
3. Apply `supabase-schema.sql` in **Supabase Dashboard → SQL Editor**. It creates/upgrades this app's tables, indexes, RLS policies, private `letter-media` bucket, profile signup trigger, rate-limited letter submission and server-clock unlock functions. Run it as a project administrator.
4. In `.env.local`, set the project URL and publishable key described below. Set the server secret key to enable secure private media uploads. Restart Next.js after changing environment variables.
5. In **Supabase → Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and add the local app URL to allowed redirects.
6. Run:

   ```powershell
   npm install
   npm run dev
   ```

Open `http://localhost:3000`.

`npm run build` and `npm run lint` validate the application. Supabase-backed tests require a configured project and credentials.

## Environment variables

`.env.local` is ignored by Git. `.env.example` contains placeholders only; no keys are generated or included.

| Variable | Required? | Purpose / where to get it |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes for deployed share links | The canonical app origin. Local `.env.local`: `http://localhost:3000`. Vercel Production: `https://new-year-wishes-ten.vercel.app` (see `.env.production.example`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase Dashboard → Project Settings → API → Project URL. This is public endpoint configuration, not a credential. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase Dashboard → Project Settings → API Keys → publishable key (`sb_publishable_…`). It is intentionally available to the browser and must be protected by RLS. |
| `SUPABASE_SECRET_KEY` | Required for private media upload/verification | Supabase Dashboard → Project Settings → API Keys → secret key (`sb_secret_…`). Server only; never use a `NEXT_PUBLIC_` prefix, commit it, or send it to a client. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional legacy fallback | Legacy projects only: Project Settings → API → legacy `service_role` key. Server only. Prefer `SUPABASE_SECRET_KEY`. |
| `DATABASE_URL` | Optional | Supabase Dashboard → Project Settings → Database → connection string. The app uses Supabase APIs/RLS, not a direct PostgreSQL connection, so this is currently unused. |
| `EMAIL_PROVIDER` | Optional / currently unused | A future transactional email provider identifier. Supabase Auth confirmation email configuration is managed in the Supabase dashboard. |
| `EMAIL_API_KEY` | Optional / currently unused | Future email-provider secret. Keep server-side. |
| `EMAIL_FROM` | Optional / currently unused | Future verified sender address for transactional email. |
| `AI_API_KEY` | Optional / currently unused | Future server-side AI writing integration. No AI calls are made by this version. |
| `CRON_SECRET` | Optional / currently unused | Future authenticated scheduled-job secret. Date unlocking is checked against PostgreSQL time on each read; no scheduler or scheduled email delivery is configured. |

Do not share `.env.local` or paste secret values into source files, browser code, logs or issue reports. Restart the dev server after changing values.

## Supabase and privacy

- Registration creates a profile through a database trigger. Username collisions receive a generated suffix.
- Letter creation calls a database function that resolves the recipient, enforces content limits, applies a per-user/IP rate bucket and writes the letter atomically.
- RLS restricts private rows to participants and checks date unlocks using PostgreSQL time. Open-when letters require a recipient action after any date lock has elapsed.
- The media bucket is private. Signed upload URLs are issued only after a server-side sender/letter ownership check. The server checks size and file signatures before recording metadata. Read URLs are short-lived and only issued after RLS authorizes the letter.
- Never place the Supabase secret/service-role key in a client component, public environment variable, or API response.
- Existing account collections and uploaded content must be backed up before applying schema changes to a live project.

## Deployment

1. Create/configure a Supabase project and run `supabase-schema.sql`.
2. In Vercel → Project Settings → Environment Variables, set `NEXT_PUBLIC_APP_URL=https://new-year-wishes-ten.vercel.app` for **Production**, then redeploy. `.env.production.example` records the exact production value. The code has a production-domain fallback and a localhost-only development fallback.
3. Add the remaining environment variables to Vercel's **server and build environment**. Only the `NEXT_PUBLIC_*` variables are intentionally public.
3. Set the Supabase Auth Site URL and allowed redirects to the production app URL.
4. Deploy with the provider's Next.js preset (for example, Vercel). Use `npm run build` as the production build check.
5. Test signup/confirmation, sign-in/out, guest letter send, authenticated media upload, recipient visibility, scheduled unlocks and cross-account denial using separate test accounts before inviting real users.

This repository does not contain deployment credentials. Registration, database writes, RLS behavior and uploads cannot be live-verified until the project URL/keys are supplied and the SQL is applied to the intended Supabase project.

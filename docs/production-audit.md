# Letters from 2026 production audit

**Audit scope:** repository snapshot in this workspace. This report does not certify a deployed Vercel/Render/Supabase environment. Live credentials and deployment access were not exercised. No credential values are included here.

**Local verification:** `npm run build` completed successfully (Next.js production build and TypeScript). `npm run lint` completed without reported ESLint findings. No feature-level browser or live-service tests were run.

## Summary

The repository contains a Next.js 16 application that talks to Supabase directly through its Route Handlers and browser/server Supabase clients. The user reports a separately deployed Render backend, but its source is not in this repository. The configured frontend API base variable is not referenced: the UI calls same-origin `/api/...` routes. No Gemini or Cloudinary integration is present in this source. The checked-in migrations are repository code; their presence does not prove that they have been applied to the live Supabase project.

The application is **not verified ready for production deployment**. Authentication, database policy behavior, uploads, cross-account isolation, and deployment settings require a real configured Supabase project and separate test accounts. Do not interpret untested areas as passing.

## Results

| Area | Status | Issues |
| --- | --- | --- |
| Environment variables | PARTIAL | Source reads Supabase URL and publishable key, and server-side media routes read Supabase secret/service-role credentials. `NEXT_PUBLIC_APP_URL` is used for app configuration. `NEXT_PUBLIC_API_URL`, Gemini, and Cloudinary values are not used by the app. `.env.local` contains names for integrations that are not implemented; values are intentionally not recorded. Deployment provider configuration was not accessible. |
| Supabase connection | NOT TESTED | No live connection was made and no credentials were inspected or reported. |
| Database schema | NOT TESTED | `supabase/migrations/` was reviewed as repository code only. Actual tables, policies, indexes, storage configuration, and migration history in Supabase were not queried. |
| Authentication | NOT TESTED | Signup, login, logout, refresh persistence, and account isolation need live test accounts. Route code uses Supabase `getUser()` and the proxy protects selected pages; this is not an end-to-end test. |
| Letter creation and delivery | NOT TESTED | Client and route code submit letters through the `submit_letter` RPC. Live persistence and recipient delivery were not exercised. |
| Replies and reactions | NOT TESTED | Route/UI code exists, but live participant permissions and persistence were not tested. |
| Media uploads | PARTIAL | Supabase private-storage upload routes, size/MIME checks, signed URLs, and metadata verification are implemented. Actual uploads, delivery, mobile capture, and storage policies were not tested. |
| Gemini integration | NOT IMPLEMENTED | No Gemini requests or writing-assistance routes were found. The configured Gemini key is unused by this codebase. |
| Memory features | PARTIAL | Timeline and memory-book routes/pages exist. Additional named features were not individually verified; the presence of schema tables alone does not mean a usable feature exists. |
| Future letters | PARTIAL | Scheduled letters and server-side unlock checks appear in the SQL and letter routes. Live direct-request enforcement was not tested against the deployed database. |
| Security and privacy | PARTIAL | Code includes server-side auth checks, RLS-dependent queries, private bucket configuration, and upload signing. Live RLS, anonymous-letter behavior, locked-letter denial, IDOR resistance, and deployed secrets were not verified. |
| Mobile responsiveness | NOT TESTED | No desktop/tablet/mobile browser pass, including 320px width, was completed. |
| Performance | NOT TESTED | No production profiling or controlled load test was run. Capacity is not guaranteed. |

## Static findings

- The environment documentation and example file do not match the local environment names. `NEXT_PUBLIC_API_URL`, `GEMINI_API_KEY`, and Cloudinary variables are present in `.env.local` but not referenced in `src`; `.env.example` instead lists legacy/future variables such as `AI_API_KEY` and `DATABASE_URL`.
- The checked-in frontend uses same-origin Next.js Route Handlers plus Supabase. A Render URL is configured locally, but no frontend call site or Render source/configuration exists in this repository, so the external service's behavior and deployment values cannot be inferred here.
- The SQL script includes RLS and private-storage policy definitions, but those definitions must be applied and validated in the intended project. Applying a schema file to production is a separate operational action and was not performed.
- The application has implemented memory/timeline, archive, memory book, future letters, replies/reactions, and private media paths. The audit brief's broader feature list includes items not demonstrated by the current route/page inventory; no unsupported features are counted as working.

## Fixes and changes

During the initial audit, no application code or live database was changed because live-service issues could not be verified. The local UI issues reproduced afterward are fixed in the follow-up below; no live database was changed.

## Required follow-up for a complete sign-off

1. Confirm the intended production Supabase project and reconcile its schema/migration history using the reviewed workflow in `docs/database-migrations.md`.
2. Provide access to the Vercel and Supabase configuration for read-only verification; configure only variables required by the selected architecture. Remove unused keys in the deployment settings after confirming no other deployment consumer needs them.
3. Run the authentication, account-isolation, letter-unlock, upload, and feature checks with two test accounts in a non-production project.
4. Perform responsive browser checks and a bounded load test against staging, then record measured results.
5. Decide whether Gemini and Cloudinary are intended requirements. They are currently not implemented; do not expect their configured keys to enable those features.

## Modified files

- `docs/production-audit.md` (this report)
- `src/app/signup/page.tsx`
- `src/app/[username]/page.tsx`

## Production decision

**Not ready for a production sign-off from this audit.** The code repository can be reviewed locally, but live database/security behavior and the requested user journeys remain untested.

## Local UI follow-up

After the initial audit, the signup and missing-collection states were reproduced locally and corrected:

- Signup now derives a username from the display name when the username field is blank; users can still enter their own username.
- An unknown collection now shows “We couldn’t find this collection” and a return-home link. It no longer shows a normal invitation or says the owner is not accepting letters while the profile is missing or loading.
- `npm run lint` completed without reported findings, and `npm run build` passed after these changes.
- The local `/jaya` request returned “Collection not found.” No account was created and no live database data was modified. A real invitation URL requires a profile created in the configured Supabase project; signup may also require the configured Supabase email confirmation flow.

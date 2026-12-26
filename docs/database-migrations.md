# Supabase database migrations

`supabase/migrations/` is the source of truth for application schema. Do not edit an already-applied migration or apply application schema changes through the Supabase Dashboard. Add a new timestamped migration for each schema change and include it in the same pull request as the feature that needs it.

## Create and test a migration

Install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and Docker Desktop. The CLI is installed separately from the Next.js runtime and is pinned to version `3.8.0` in GitHub Actions.

Set `db.major_version` in `supabase/config.jsonc` to match the PostgreSQL major version of the Supabase project before running the local stack.

1. Start Docker Desktop and create a timestamped migration:

   ```powershell
   npm run db:migration:new -- add_letter_feature
   ```

   The Supabase CLI creates a versioned SQL file under `supabase/migrations/`. Put the schema change in that new file; keep old migrations immutable.
2. To generate SQL from changes made to the local database instead, use `supabase db diff -f add_letter_feature`, then inspect and edit the generated migration.
3. Apply the complete history to a clean **local** Supabase database and lint it:

   ```powershell
   npm run db:test
   ```

   This starts the local stack and resets only its database before applying migrations. It does not link to or connect to production. Do not add production credentials to this command or to the verification workflow.
4. Review the migration SQL and its effect on existing rows, constraints, indexes, RLS policies, functions, triggers, and storage. Submit it with the feature for pull-request review. Avoid destructive DDL; any requested destructive change requires explicit approval.

The `Supabase migrations` GitHub Actions check independently starts a fresh local Supabase instance, applies all migrations, and runs the database linter on migration pull requests.

## Production deployment

Production deployment is deliberately manual and separate from Vercel/Render app deployments:

1. Configure GitHub repository **Settings → Environments → New environment** named `supabase-production`. Add required reviewers and restrict deployments to `main`.
2. Add `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` as secrets on that environment. Add `SUPABASE_PROJECT_REF` as an environment variable. Use a dedicated Supabase CI access token; keep these credentials exclusively in this protected migration environment, never in Vercel, Render, app environment files, or pull-request jobs.
3. Protect `main` with pull-request review and required status checks. Review and merge the migration only after the local migration workflow passes.
4. From GitHub Actions, manually run **Supabase migrations** on `main`. It validates the migrations again, pauses for the protected-environment approval, links only the configured production project, and runs `supabase db push --remote --yes`.

The production job only runs `db push`; it never runs `db reset`, `db pull`, or `migration repair`. It executes only committed pending migrations and has no implicit reset step. Review every migration for data-changing or destructive statements; the pull-request review and protected-environment approval are required before deployment. The test job has no production secrets and uses an unlinked local database.

## Adopting the existing Supabase project

The first migration (`20261226215900_initial_schema.sql`) captures the schema previously maintained in the root SQL script. For an empty project, deploy it through the normal reviewed workflow.

For a project already initialized from that SQL script, check its migration history and compare its live schema to the baseline before the first production deployment. If the live schema exactly matches the baseline, record the baseline as already applied so it is not replayed:

```powershell
supabase link <project-ref>
supabase migration repair --status applied 20261226215900 --remote --yes
```

`migration repair` changes migration-history metadata only; it does not execute or validate the SQL. Do not mark the baseline applied unless you have verified schema parity. If it does not match, review `supabase db push --dry-run --remote`: deploy the reviewed baseline through the protected workflow only if its changes are understood and approved; for unrelated drift, add a migration that reconciles it and test/review that migration first. Never use `db reset` or mark an unverified schema as applied against production.

The media rate-limit migrations use an aliased counter column. The follow-up migration `20261226223000_qualify_letter_rate_bucket_count.sql` also redefines `submit_letter` with an aliased rate-limit table and qualified `RETURNING bucket.request_count`, removing any PL/pgSQL ambiguity for letter submissions. After the protected deployment workflow applies the pending migration, retry the affected letter or media request; no Dashboard SQL is needed.

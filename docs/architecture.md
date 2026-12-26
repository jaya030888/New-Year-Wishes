# Application architecture

## What is present in this repository

The checked-in application is a Next.js 16 frontend with Next.js Route Handlers. It has a Supabase browser client, a cookie-aware Supabase server client, and a private-media route that uses a server-only Supabase key. The repository does not contain the separately deployed Render service's source code, package manifest, route definitions, or deployment configuration. The Render service is therefore treated as an external system declared by the project owner, not as code audited here.

```mermaid
flowchart LR
  B[Browser] -->|Pages and same-origin /api/* requests| V[Vercel: Next.js app]
  B -->|Supabase Auth client| S[Supabase Auth, database, storage]
  V -->|Supabase APIs and private storage operations| S
  B -. "No call found in this repository" .-> R[Render: external Node.js service]
  V -. "NEXT_PUBLIC_API_URL exists locally but is unused" .-> R
```

All frontend `fetch()` calls found in `src` use relative paths such as `/api/letters`, `/api/profile`, and `/api/memories`. Those requests go to the same origin that served the Next.js frontend. The Route Handlers then call Supabase directly. No source reference to `NEXT_PUBLIC_API_URL` was found.

## Next.js API routes in this repository

| Route | Methods | Observed responsibility |
| --- | --- | --- |
| `/api/letters` | GET, POST | Read paginated/filtered letters and submit a letter using the Supabase `submit_letter` RPC. Submission also stores song links and hidden final messages atomically. |
| `/api/letters/[id]` | GET, PATCH | Read a letter and edit sender-owned letter fields. |
| `/api/letters/[id]/media` | GET, POST, PUT | Issue a private upload URL, verify uploaded media and metadata, and issue short-lived read URLs. Supports authenticated senders and guests using a hash-checked letter capability that expires after 24 hours. Uses Supabase Storage and a server-only Supabase key. |
| `/api/letters/[id]/open` | POST | Open an eligible locked letter through a Supabase RPC. |
| `/api/letters/[id]/reactions` | POST | Add a participant reaction. |
| `/api/letters/[id]/replies` | GET, POST | Read and add letter replies. |
| `/api/profile` | GET, PATCH | Read and update the signed-in user's profile. |
| `/api/profiles/[username]` | GET | Read public collection profile information. |
| `/api/archive` | GET | Read a paginated archive. |
| `/api/memories` | GET, POST | Read and create timeline memories. |
| `/api/memory-book` | POST | Generate/download a memory-book PDF using `pdf-lib`. |

This is the complete API route inventory under `src/app/api` at audit time. No Gemini or Cloudinary call is present in these routes or elsewhere in `src`.

The personal letter-box flow stays on the existing path: the browser posts to the Next.js letter route, which calls the Supabase submission RPC. For guests attaching media, Next.js returns a random one-letter upload capability once, stores only its SHA-256 hash and 24-hour expiry with the letter, and checks it before issuing or confirming a private Storage upload. The token is not returned by inbox or letter reads. Recipient media and hidden-message RLS also respect date and open-when locks. The Render service remains outside this flow because no Render source or frontend call site is present in this repository.

## Environment placement based on source references

| Variable | Placement indicated by this code | Evidence / notes |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Vercel build/runtime | Read by `src/lib/env.ts` as public app URL configuration. |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel build/runtime | Used by the browser client, server client, and `src/proxy.ts`. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel build/runtime | Used by the browser client, server client, and proxy. It is explicitly public. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel build/runtime only for legacy fallback | Read as a fallback by the browser client, server client, and proxy when the publishable key is absent. |
| `NEXT_PUBLIC_API_URL` | Intended as Vercel public configuration, currently unused | It is present in the local environment and points at a Render host, but no application source reads it. It does not currently connect the frontend to Render. |
| `SUPABASE_SECRET_KEY` | Vercel server runtime for this implementation | `src/app/api/letters/[id]/media/route.ts` uses it for signed storage upload/verification operations. It must not be exposed to browser code. The optional legacy service-role fallback is also read there. |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel server runtime only as legacy fallback | Read by `getServerEnv()` and used by the media route only if `SUPABASE_SECRET_KEY` is absent. |
| `GEMINI_API_KEY` | No placement verified from this repository | It is present in the local environment but is not read by application code. If the external Render service uses Gemini, its key belongs in that Render service's environment; backend source/config is needed to confirm. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No placement verified from this repository | These local environment names are not referenced by application code. If the external Render service actually uses Cloudinary, configure only the credentials it consumes in Render. |
| `AI_API_KEY`, `DATABASE_URL` | No current runtime consumer | `AI_API_KEY` is read into a config object but no feature consumes it. `DATABASE_URL` is documented as unused and has no source reference. |

Do not copy secrets between Vercel and Render just because similarly named values exist locally. Assign each secret to the service whose source consumes it. The external Render repository/configuration is needed to verify its required variables.

## Canonical production links

`src/lib/app-url.ts` is the shared URL builder for absolute links that leave the current page. It reads `NEXT_PUBLIC_APP_URL`; production defaults to `https://new-year-wishes-ten.vercel.app` if the setting is absent, while development defaults to `http://localhost:3000`. Letter-box usernames are URL-encoded before being appended to the base. Dashboard Copy Link, native Share, its invitation message, the settings preview and the post-letter signup/dashboard action use this builder. The app has no email-sending or QR-code generation feature in this repository, so there are no email or QR links to update here. Set the Vercel **Production** environment variable to the exact production URL and redeploy; `.env.production.example` records that value. `.env.example` remains local-only.

The deployed domain could not be reached from the current environment during this change, and the browser automation session rejected the tab as outside its session. Live Copy Link, native sharing and cross-device opening therefore remain unverified. A production-domain default protects generated URLs in a production build, but it does not replace setting the Vercel Production environment variable.

## Integration and CORS findings

- **Frontend to Render:** no request is made by the checked-in frontend. `NEXT_PUBLIC_API_URL` is unused, so setting it alone has no effect.
- **Render routes and framework:** cannot be identified from this repository. The Vercel app uses Next.js Route Handlers; that does not establish the Render framework or its API surface.
- **Gemini, Supabase, and media on Render:** cannot be verified without Render source or service access. In this repository, Supabase Auth, database queries, RPCs, and media operations are handled by the browser Supabase client and Next.js Route Handlers. Gemini and Cloudinary are not implemented.
- **Potential duplication:** the Vercel API responsibilities are listed above. Duplication with Render cannot be established until the Render route inventory is available. There is no local proxy or rewrite from Next.js to Render.
- **CORS:** no CORS middleware, `Access-Control-*` header handling, or cross-origin Render `fetch()` exists in this repo. Current browser API calls are same-origin and do not need Render CORS. If the frontend is later changed to call Render directly, Render must explicitly allow the production Vercel origin and required methods/headers.
- **Connectivity check:** a read-only GET to the configured Render origin and an OPTIONS preflight-shaped request for `/api/letters` could not resolve the hostname from this environment (`No such host is known`). A separate web fetch of that same origin also reported it was inaccessible. These checks do not prove the Render service is down; live API health and CORS remain unverified.

## Integration problem and next verification

The repository contains a Render URL setting but no call site, so the deployed Render service is currently disconnected from this frontend as far as the checked-in code shows. No existing feature was redirected or changed during this audit.

To complete the external-service audit, provide the Render backend repository or its route/configuration source and a reachable health/API URL. Then compare its routes with the inventory above, inspect its environment variable reads and CORS allowlist, and test a real browser-origin preflight. Until then, do not assume Gemini or other Render-only operations are available to this frontend.

## Personal letter-box verification

`npm run lint` and `npm run build` pass for the repository changes. The full Person A → guest Person B → Person B account → Person A reply journey was not run against Supabase: it requires the updated SQL schema/function to be applied and two test accounts in a non-production project. No live account, letter, or storage object was created during implementation. After applying the schema, verify that guest letter and media submission succeeds, each owner sees only their inbox, a guest can then register and receive their permanent link, and the other owner can reply through that link.

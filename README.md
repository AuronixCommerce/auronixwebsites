# Auronix Websites

Independent Next.js application for the Auronix Commerce LLC web design division.

## Run locally

Use Node.js 22 or 24. Install with `npm ci`, then run `npm run dev`. The public website works without service credentials. Copy `.env.example` to `.env.local` to enable integrations. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e`. Browser tests use Chromium from Playwright or the executable named by `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

## Configure an independent environment

1. Create a separate Firebase project and Firestore database. Deploy the supplied deny-by-default rules and indexes with the Firebase CLI. Enable Firebase email/password authentication and configure `FIREBASE_WEB_API_KEY`. Give approved, verified accounts the custom claim `awRole: "admin"` or `awRole: "editor"` with Firebase Admin tooling. Editors have read-only admin access. There are no preset credentials. Use the Firebase Admin service account variables or application default credentials. Set `TRACK_TOKEN_SECRET` to at least 32 random characters and guard it in secret storage.
2. AIO uses the public Auronix Commerce chat endpoint by default and streams verified token events through /api/aio. No keys are needed for that mode. To disable it, set AIO_PUBLIC_SSE_ENABLED=false. For authenticated JSON completions, set AIO_TRANSPORT=developer and AIO_API_KEY. If the transport is unspecified, a supplied key selects developer mode. Shared Firestore throttling applies when configured. Otherwise the gateway uses a bounded per-instance limit plus the parent service’s own limits. Configure a trusted proxy header on non-Vercel hosts or visitors share a bucket. No cookies, IP headers or developer secrets go to public chat.
3. Configure Hostinger SMTP using an authorised business mailbox. Configure an internal `LEAD_NOTIFICATION_EMAIL`. Admin email delivery records distinguish SMTP acceptance from failed attempts and permit manual retries. SMTP acceptance does not confirm inbox delivery.
4. For public intake, configure both Cloudflare Turnstile variables and set `REQUIRE_TURNSTILE=true`. Configure a trusted, platform-injected client address header for the deployment. With no trusted address header, IP-based throttles use a shared bucket. Configure Firebase TTL on rate-limit expiry when deploying indexes.
5. Set `APP_URL` to the actual HTTPS origin for this deployment. When testing a credentialed preview, configure this per environment. Do not reuse parent production credentials or send private data to fictional demo sites. Do not place external concept links in preview records unless the target is appropriate for client access.

## Deploy and operate

Vercel review deployments can render public pages without credentials. Choose a commercial-capable plan for commercial operation. Alternatively, use the existing Hostinger VPS with Node 22/24, `npm ci && npm run build`, and `npm run start` behind a TLS-enabled reverse proxy. Set secrets on the host and configure HTTPS before allowing production sign-ins. Configure the custom domain after choosing the target and checking DNS ownership. Keep the reference website project separate.

Set up recurring Firestore exports and review access to backups. Roll back through Vercel's deployment history or redeploy a verified Git commit on the VPS. Introduce schema changes additively. For deletion requests, use the lead deletion control after checking linked projects, contracts, exported backups, and inboxes. The lead deletion control covers the lead, notes, matching request, bounded preview/feedback records and related email jobs. Other retained records require separate administrative review.

## Scope and launch verification

Public features include service and industry routes, five isolated fictional demo interfaces, local AIO conversations, guided request and brief forms, private tracking and preview feedback. The admin dashboard includes lead, preview, customer, project, quote and invoice workflows, email retry, audit entries and database-derived metrics. Some commercial administration is intentionally record-based. Saved content records do not yet drive the public copy. Document PDFs use the built-in Latin font, so unsupported glyphs become question marks. History is local to the browser. The public work panels are brand artwork, not project screenshots. Verify external portfolio URLs and replace panels with cleared screenshots if required. Draft legal copy needs commercial review. There is no production Firebase, SMTP, Turnstile or AIO credential included. Repository CI tests the public and fail-closed paths. Credentialed flows and commercial hosting require separate validation.


# CrumbCode Audit Report

Audit only. No code was changed. Scope: `server/CrumbCodeBackend` (.NET 8 / EF Core / MySQL / S3), `ui` (Next.js 15, React 19), `infrastructure/`, CI, Docker.
Method: static read of controllers, services, repositories, models, auth config, FE auth/actions/middleware, deploy scripts. Nothing was run, so items marked "verify" need a live check.

## 1. Summary

The app is a cake-shop brochure site plus an admin CMS. The deploy pipeline (tag, ECR, SSM, rollback script) is the best-built part. The application code under it is not production-safe.

**Headline problem: the admin API has no authentication.** Anyone on the internet can create, edit and delete content, read contact messages and user counts, and download any file in the S3 bucket. Fix this before anything else.

| Area | State |
|---|---|
| Security | Critical. Auth is off on the admin API, and self-registration grants Admin. |
| Seeding | Missing. No admin, role, reference-data or dev-data seeding exists. |
| Admin CMS | Works as a CRUD shell. Several bugs, no workflow, no audit trail. |
| Public FE | Thin brochure. Client-rendered, no ordering, hardcoded content. |
| Tests / quality gates | None (0 FE tests, 0 backend tests, CI only builds). |
| Deploy / infra | Good structure. Secrets, backups and proxy config have gaps. |

---

## 2. Security

### Critical

**S1. Admin endpoints are unauthenticated.**
`Controllers/ProtectedController.cs:11` has `// [Authorize(Roles = "Admin")]` commented out. Only `SocialMediaController` carries `[Authorize]`, and that checks login, not role. So these are open to anonymous callers:
- `api/cake/*`, `api/media/*`, `api/contact/*`, `api/notification/*`, `api/dashboard/get`, `api/media/sum`
- Writes: cake upsert/delete/restore, media upsert (file upload to S3), media delete.
- Reads: all contact messages (names, emails, message bodies), notifications, user counts.

The FE never sends credentials the backend checks, so this goes unnoticed in normal use.

**S2. Anyone can register as Admin.**
`AuthController.Register` picks the role with `model.Email.Contains("@procyonfiji.com")`.
- `Contains`, not "ends with", so `a@procyonfiji.com.evil.test` or `x@procyonfiji.com@evil.test` also qualify.
- Email ownership is never verified, so typing `anyone@procyonfiji.com` is enough.
- `Register` is anonymous and returns a signed JWT immediately.

**S3. Email "confirmation" is meaningless.**
`POST api/auth/confirm-email/{id}` is anonymous, takes the user id (not a token), and sets `EmailConfirmed = true`. The id is in the JWT that `Register` returns. No email is ever sent. `Register` also issues a working token to unconfirmed users, so the check in `Login` only blocks the login endpoint.

**S4. Arbitrary S3 object download.**
`GET api/media/download?objKey=` passes the key straight to `GetObjectAsync`. Combined with S1, anyone can read any object in the bucket (path traversal inside the bucket, not only `crumbcode/`). It also buffers the whole file in memory (`MemoryStream`).

**S5. `/api/auth/me` trusts an unsigned token.**
It uses `ReadJwtToken`, which parses without validating the signature, and the controller is `[AllowAnonymous]`. A forged token carrying a victim's email returns that user's id, username, email and role, and echoes the token back.

### High

- **S6. Spoofable contact messages.** `NewContactMessageRequest.UserId` comes from the request body. Anyone can post as any user. The FE also forces a login before a customer can contact the shop, which is a conversion problem as well.
- **S7. Public endpoints expose soft-deleted data.** `api/site/get-all-cakes` and `get-all-media` accept `IsDeleted`, `IsAvailable`, `ShowInGallery` from the query string. A caller can request `isDeleted=true`. `get-storage-used` is public and leaks bucket usage.
- **S8. Token handling.**
  - JWT lives 7 days, with no refresh and no revocation.
  - The login cookie is set to 1 hour while the token is valid for 7 days. Register sets a different cookie (`SameSite=None`, 7 days).
  - The FE also stores the token in `localStorage` (`UserContext.tsx`) and the axios interceptor reads it from there. That cancels the benefit of the HttpOnly cookie, since any XSS steals the token.
  - `/api/auth/logout` is called by the FE proxy route but does not exist on the backend, so logout never clears the HttpOnly cookie.
- **S9. No rate limiting or bot protection** on login, register, contact submit or upload. The hand-rolled lockout in `Login` also differs from Identity's (`CheckPasswordSignInAsync(..., false)`).
- **S10. User enumeration.** Login returns different messages and status codes for unknown email, unverified email (422) and locked account.
- **S11. Uploads are unvalidated.** No size cap, no extension/MIME allowlist, no content sniffing. `ContentType` is trusted from the client. Anonymous callers can fill the bucket (S1).
- **S12. Secrets and credentials.**
  - Static `AccessKey`/`SecretKey` in env for S3, although production runs on EC2 with an instance policy. Use the instance role and drop static keys.
  - `AmazonS3Service.UploadFileAsync` ignores the injected client and rebuilds one from raw env vars (it also drops `ServiceURL`, so it behaves differently from every other method).
  - The prod compose file uses MySQL **root** as the app user by default.
  - `JWT:SigningKey` has no length or entropy check. The only guard is a bare `InvalidOperationException`.

### Medium

- **S13.** `ApiResponseMiddleware` returns `ex.Message` for unhandled exceptions and raw MySQL messages for DB errors. Return a generic message plus the trace id.
- **S14.** No security headers (CSP, HSTS, X-Content-Type-Options, frame options) on API or Next. HTTPS redirect is commented out. No `UseForwardedHeaders`, so behind Caddy the logged client IP is the proxy and any scheme-dependent logic sees http.
- **S15.** `AllowedHosts: *`. FE `axios.ts` and `actions/User.ts` define an `https.Agent({rejectUnauthorized:false})`, which disables TLS verification if it is ever wired in.
- **S16.** Role naming is inconsistent. The DB is seeded with `Admin`/`User` (`ApplicationDBContext.cs`). `Roles.cs` defines `admin`/`user` but is never called. The FE upper-cases roles. Pick one, use a constants class and a named policy.
- **S17.** The Next.js `middleware.ts` guard is dead code: `pathname.startsWith("/")` is true for every path, so it always returns `next()`, and the real checks are commented out. No admin page is server-guarded; the admin layout does no auth check at all. `UserContext.checkAuth` also calls `JSON.parse(localStorage.getItem("user") ?? "")`, which throws on a first visit.
- **S18.** Dependencies. Next.js `15.3.2` is old; recent Next/React RSC advisories apply to ranges around it. Run `npm audit` and `dotnet list package --vulnerable` and upgrade. `package.json` also has `http: ^0.0.1-security` (a stub/placeholder package) and `next-themes` and `@types/*` in the wrong dependency sections.
- **S19.** No audit log of who changed what. Notifications are created for edits but record no actor. `UserContextService` is a singleton holding mutable per-request state and is unused. Remove it or make it scoped.

### Recommended fix order for security
1. Re-enable `[Authorize(Roles="Admin")]` on `ProtectedController`; make contact-create the only anonymous write (with captcha + rate limit).
2. Remove the email-domain role rule. Registration creates `User` only. Admins come from seeding or an admin-only invite endpoint.
3. Real email verification (Identity token + link) or drop self-registration entirely (see section 5).
4. Replace `/auth/me` token parsing with `[Authorize]` + `User.Claims`. Add a real `/auth/logout`.
5. Lock `download` to DB-known keys, or drop it and use presigned URLs.
6. Cookie-only auth (HttpOnly, one lifetime), remove `localStorage` token, shorter access token + refresh.
7. Upload allowlist and size limit; rate limiting (`AddRateLimiter`); security headers; forwarded headers.

---

## 3. Backend quality and bugs

- **B1. Media update breaks images.** `MediaRepository.UpdateAsync` uploads under `{folder}/{guid}.ext` (inside `UploadFileAsync`), then sets `ObjectKey = "crumbcode/" + another-new-guid + ext` and `Url = <the uploaded key>`. The stored key points to an object that does not exist, and the old object is orphaned.
- **B2. `CreateAsync` returns an empty `new MediaDto()`.** The mapper call is commented out, so the client never gets the created record.
- **B3. Cake update ignores fields.** `UpdateAsync` does not write `IsAvailable`, `Type`, or allergens. The returned DTO has no media, and `CakeType` is null because it was not `Include`d. The returned `UUID` is not set either. (`CakeDto` built by hand twice instead of using the mapper.)
- **B4. Hard-coded production strings.** `GetImageSignedUrl` does `url.Replace("com/mctechfiji","com")`. A bucket name is baked into the code and `next.config.ts` (`mctechfiji.s3.us-east-1...`). Fix the S3 client config (virtual-host vs path style) instead of patching URLs.
- **B5. Signed URLs on every list call.** `GetAll` signs each item one by one, with a 15-minute expiry. Cached or statically rendered pages end up with dead image URLs. Use a CDN (CloudFront) in front of a public-read prefix or OAC, with stable URLs.
- **B6. Soft-delete only.** Nothing is ever purged and S3 objects are never deleted, so storage only grows. The `DeleteFileAsync` helper builds `folder/fileName` but keys are stored with the folder already, so it would miss. The admin bin page is deleted in the working tree, but notification `actionUrl`s still point to `/admin/bin?...` and to non-existent routes like `/admin/cake/{uuid}`.
- **B7. Paging.** `PageNumber` and `PageSize` are not lower-bounded (`PageNumber=0` gives a negative `Skip`, `PageSize=0/-1` is accepted). `CakeQueryObject` is reused for media, messages, notifications and social media, and has a default `SortBy=ASC` that disagrees with the `_ =>` case.
- **B8. Misc.**
  - `SumStorage` loads every size into an unused list before summing.
  - `BaseModel` uses `DateTime.Now` while the repositories use `UtcNow`.
  - Controllers return `BadRequest`/`Unauthorized` inconsistently (`GetOne` media returns 401 when missing). Response shape is a mix of `ApiResponse<T>`, bare strings and `ModelState`.
  - Request bodies bind straight to models with few validations (`[Required]` only on a couple of fields, no length limits, no price range).
  - `SiteSettings` exists as a model but is not a `DbSet`, so site name, contact details and footer text cannot be edited.
  - `Allergen` has no controller, no UI, no seed. `Cake.Type` (string) duplicates `CakeTypeId`.
  - `ProtectedController` has `[Route("[controller]")]` and `BaseController` defines a catch-all `DELETE {uuid}` that every child overrides differently.
  - `TokenMiddleware`, `UnprotectedController`, `Roles`, `UserContextService`, `TokenService.GetUserIdFromToken` (looks for a claim, `nameid`, that is never written) are dead code.
- **B9. Architecture.** Repositories send notifications and build DTOs and call S3. The "repository" layer is really a service layer. Mappers are static. There is no unit-of-work or transaction around "upload to S3 + write row" (the transaction in `CreateAsync` cannot roll back an S3 upload). Consider: thin repositories, application services, an S3 cleanup job for orphans.
- **B10. Observability.** Console `WriteLine` for S3 and DB errors. Request logging is plain text with IP/UA but no user id. No structured logging (Serilog), no metrics, no correlation to the FE.
- **B11. Migrations.** 21 migrations with names like `init2`, `ContactMessage2`, `ContactMessage3`. Consider squashing before launch. `--migrate` on boot plus a separate `db-migrate` service plus the deploy script is three paths for one job; keep one.

---

## 4. Frontend (public site)

- **F1. Everything is client-rendered.** `app/(navbar)/page.tsx` is `"use client"` and the sections fetch in the browser. The home page, cakes and gallery are the SEO surface of a shop and should be Server Components with `fetch` + revalidation (ISR). 88 files carry `"use client"`.
- **F2. Duplicate providers.** `AuthProvider` wraps the whole app in the root layout and again around `ContactSection` on the home page. `Header` is imported and unused in several files.
- **F3. Wrong SEO/metadata.** `metadata` points to `https://crumbcode.com` (OG image and twitter image URLs 404); the real domain in the Caddyfile is `crumbcodefiji.com`. No `sitemap.xml`, `robots.txt`, JSON-LD (`Product`/`LocalBusiness`), or per-page metadata.
- **F4. No way to buy or enquire properly.** There is no product detail page, cart, order request or checkout. "Cake Order" is only a contact-form type, and the form requires an account first. The contact form shows a placeholder phone number ("999999"). No success email is sent, even though the confirmation text says to check email.
- **F5. Content is hardcoded** (about text, features, footer, social). `SiteSettings` was meant to cover this and was never wired.
- **F6. Quality.** 43 `localStorage`/`console.log`/`console.dir` call sites, including debug logs of login responses and the token in the browser console (`console.log("d12456", res)`). `use-mobile` exists twice (`.ts` and `.tsx`). Axios timeout is 100000 with a "10 seconds" comment. Gallery has no lightbox, lazy loading control or alt-text fallback. Auth pages for Google login and `/auth/verify-email` are referenced but the verify page does not exist (login redirects to it on 422).
- **F7. Accessibility and UX.** No visible skip link, focus management in dialogs not reviewed, colour contrast not checked, loading states are plain "Loading..." text. Run Lighthouse and axe before launch.
- **F8. No error boundaries.** Only `error/internal-server-error` and `unauthorised` pages exist as routes; there is no `error.tsx` per segment.

---

## 5. Admin CMS

Current state: sidebar with dashboard, cakes, categories, media, messages, notifications, socials, site, bin. Separate create/edit pages, plus five hand-rolled React contexts in addition to TanStack Query.

Issues:
- **A1. No real access control** (S1, S17). The UI hides things with `RoleWrapper`, which is cosmetic.
- **A2. State management is doubled.** `CakeContext`, `CakeTypeContext`, `MediaContext`, `NotificationContext`, `SocialMediaContext` each re-implement fetch/cache. `todo.txt` already notes "in the context, i cant change the values". Remove the contexts and use TanStack Query hooks with invalidation and optimistic updates.
- **A3. The bin page and its components are deleted in the working tree** (git status shows `bin/page.tsx`, `BinCakeSection.tsx`, `RestoreButton.tsx` removed) but the backend still emits links to `/admin/bin`. Restore is only wired for cakes (`cake/restore`); media, socials and messages have no restore.
- **A4. Missing CMS basics.**
  - Search, filters and sort on tables; bulk actions; drag-to-reorder for featured cakes and gallery.
  - Draft/published state and scheduled publish. `IsAvailable` is the only switch.
  - Preview before publish.
  - Allergens and ingredients management (the `todo.txt` says "create using sql for now").
  - Image tooling: crop, resize, WebP/AVIF, thumbnails, focal point. Media is stored at upload size.
  - Alt-text required and checked.
  - Media usage tracking (which cakes use this image) before delete.
  - Audit log and "last edited by".
  - Pagination controls consistent across pages.
- **A5. Messages inbox is read-only in practice.** `compose-message.tsx` exists, but no email provider is configured, so replies cannot be sent. Add SES/Resend, status (new/in progress/done), assignment, and reply threads. Mark-read uses `GET` (`notification/mark-read`), which is state-changing and should be `POST`/`PATCH`.
- **A6. Notifications are noise.** One is created for every cake or media edit, with no actor, dedupe or retention. Limit to real events (new message, failed upload) and add a retention policy.
- **A7. Dashboard** shows four counts. Add latest messages, unpublished items, storage vs quota, recent edits.
- **A8. Admin routes live under `(nonavbar)/admin` with `(nosidebar)` for create/edit.** Edit pages therefore lose navigation context; use modal/side-sheet or a shared layout.

---

## 6. Seeding

**Current state: effectively none.**
- Roles come from `HasData` in `OnModelCreating` (`Admin`, `User`, with no stable ids set). `Roles.EnsureRoles` is dead code.
- There is **no admin seeding**. The only way to get an admin is S2 (the email-domain trick), which must be removed.
- Allergens, ingredients, cake types and site settings are "create using sql for now" (`todo.txt`).
- No dev fixtures. A fresh clone gives an empty site with no way to log in as admin.
- Compose references S3 `ServiceURL` + `ForcePathStyle`, which suggests MinIO was intended, but no MinIO service is defined.

**Recommended design (no code written here):**
1. **Startup bootstrap (every environment, idempotent).** Ensure roles via one `Roles` constants class. Ensure one admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` env vars (SSM in prod). Create only if absent, mark email confirmed, force password change on first login. Never seed a default password in code.
2. **Reference data seed (all environments).** Allergens (the 14 major allergens), default cake types and colours, a `SiteSettings` row, default social links. Keep as versioned data in a JSON/CSV file or a `--seed` command, using upsert by natural key (`Name`/`Slug`) so reruns are safe. Do not use `HasData` for rows admins can edit; it fights migrations.
3. **Dev/demo seed (non-production only, behind `--seed-demo` or `ASPNETCORE_ENVIRONMENT=Development`).** Generated cakes, categories, messages, and media from a small set of licence-free sample images uploaded to local MinIO. Use Bogus with a fixed seed so data is reproducible.
4. **Run order.** `--migrate`, then `--seed` as a separate job in `compose.app.yml` and in `deploy.sh` (after migrate, before start). Seeding failure should trigger the existing rollback.
5. **Add a `make seed` / `make reset-dev` target**, plus a MinIO service and bucket-init step in `docker-compose.yml`, so a new developer reaches a working admin in one command.
6. **Test it.** An integration test that runs migrate + seed twice against a Testcontainers MySQL and asserts no duplicates.

---

## 7. Infrastructure, CI/CD, operations

Strengths: tag-driven release, OIDC trust to AWS, SSM-rendered env files (never committed), pre-deploy DB dump, health gating, automatic rollback, loopback-only published ports, log rotation, per-app naming for the shared host.

Gaps:
- **I1. CI does not test or scan.** `ci.yml` only builds. There is no lint (`next lint` exists), typecheck gate, unit tests, `npm audit`, `dotnet list package --vulnerable`, CodeQL, Trivy on images, or secret scanning. Release workflow should require CI to pass on the tagged commit.
- **I2. No tests anywhere.** Start with backend integration tests for auth rules (an anonymous call to every admin route must return 401, a `User` role must return 403) because S1 shows a regression there would be silent.
- **I3. Backups.** One file, `pre-deploy.sql`, overwritten each deploy and stored on the same host as MySQL. Add scheduled dumps (or RDS), off-host copy to S3 with lifecycle, and a restore drill. Rollback by `DROP DATABASE` + restore is correct only because the app is stopped; document that, and note it discards anything written since the dump.
- **I4. Dev/prod compose drift.** Three compose files (`docker-compose.yml`, `.production.yml`, `.arm64.yml`) plus `compose.app.yml` repeat the same env block. `docker-compose.production.yml` appears superseded by `infrastructure/release`. Remove or document. Dev compose publishes backend port 5080 publicly and uses root DB user.
- **I5. Images tagged `rudrprasad/...` in Makefiles and compose** while prod pulls from ECR. Pick one registry.
- **I6. Frontend config is baked by `sed` at container start** (`docker-entrypoint.sh` rewrites a placeholder in built JS). It works but is fragile. Prefer server-side runtime config (`API_INTERNAL_URL` is already used server-side) and avoid inlining `NEXT_PUBLIC_*` where not needed.
- **I7. Health/monitoring.** `/health` checks the DB only. Add S3 reachability as a non-fatal check, uptime monitor, error tracking (Sentry), and alerts on 5xx and deploy failure.
- **I8. Dockerfiles.** Backend image runs as root (no `USER app`). Use the `app` user available in .NET 8 images. Pin base images by digest. Add `HEALTHCHECK`.
- **I9. CDN/edge.** Put CloudFront or Caddy caching in front of images and static assets. Add rate limiting at Caddy as defence in depth.

---

## 8. Prioritised roadmap

**Week 0, stop the bleeding (security)**
1. Re-enable admin authorisation on all protected controllers (S1).
2. Remove email-domain admin rule (S2) and anonymous confirm-email (S3).
3. Lock down `download`, `me`, public query filters (S4, S5, S7).
4. Rotate the JWT signing key and any S3 keys after the above ships; invalidate existing tokens.
5. Add an automated test that every route's auth requirement is as intended.

**Weeks 1-2, foundation**
6. Seeding system (section 6) and a documented one-command dev setup with MinIO.
7. Cookie-only auth, proper logout, short-lived token + refresh, rate limiting, upload validation.
8. CI gates: lint, typecheck, tests, dependency and image scanning.
9. Fix B1-B3 (media key bug, mapper returns, cake update fields) and add tests for them.

**Weeks 3-6, product**
10. Server-render the public site, fix SEO and domain, add sitemap, structured data, image CDN.
11. Proper enquiry/order flow: guest contact form with captcha, email delivery, status tracking in admin.
12. Admin CMS upgrade: TanStack Query only, search/bulk/reorder, draft/publish, allergens, site settings editor, audit log, media usage and purge job.

**Later**
13. Backups and monitoring, container hardening, squash migrations, retire the unused compose files and dead code.

---

## 9. Quick wins (under an hour each)

- Uncomment `[Authorize(Roles = "Admin")]` and fix role casing (S1, S16).
- Delete `TokenMiddleware`, `UnprotectedController`, `UserContextService`, `GetUserIdFromToken` dead code.
- Remove `console.log` of login payloads in `UserContext.tsx`.
- Fix `middleware.ts` condition or delete it in favour of a server-side layout check.
- Correct site URLs in `layout.tsx` metadata to the real domain.
- Add `USER app` to the backend Dockerfile.
- Make `mark-read` a POST.
- Return a real DTO from media create.
- Put lower bounds on `PageNumber`/`PageSize`.

## 10. Items to verify live

- Whether any reverse-proxy rule or network ACL already blocks the admin API paths (S1 assumes none; the Caddyfile shown proxies everything).
- Whether production already contains accounts created through S2 with unexpected Admin roles. Review the `AspNetUserRoles` table and the `AspNetUsers` emails.
- Bucket policy and whether objects outside `crumbcode/` are sensitive (S4).
- `npm audit` / `dotnet list package --vulnerable` output for S18.
- Check S3 access logs and the upload prefix for unexpected files uploaded through S1.

# CrumbCode production roadmap

Follow-up to `AUDIT_REPORT.md`. Security items were closed in `a1241ed` (Authentik SSO, admin-only API, upload validation).

## Phase 1: Bug fixes and quick wins
- [x] Cake update writes `IsAvailable`; update and restore return a full DTO (`Id`, `UUID`, category, signed media URL)
- [x] Notification links point to routes that exist
- [x] SEO metadata uses the real domain (`crumbcodefiji.com`)
- [x] Remove debug `console.log` calls
- [x] Admin sidebar shows the signed-in SSO user instead of placeholder text
- [x] Backend container runs as non-root user

## Phase 2: CMS core
- [x] Site settings editor (`SiteSettings` table, API, admin page, used by public site)
- [x] Allergens CRUD and allergen picker on cakes (shown on public cake cards)
- [x] Bin: list deleted items, restore and permanent purge for all content types (S3 objects removed on purge)
- [x] Contact messages: status (new / in progress / done), search, unread marker, reply by email, delete
- [x] Socials can be deleted (to the bin)
- [x] Server actions attach the admin token automatically (category create and social save/edit were failing with 401)
- [x] Broken public links fixed (`/menu`, `/about`, `/order`)

## Phase 3: Admin state cleanup
- [x] Category edit works: `get-one` and `upsert` endpoints, editor loads the category, list shows cake count; delete un-assigns cakes instead of failing on the foreign key
- [x] Remove dead code: media `columns`/`dataTable`, unused media helpers in `actions/CakeType.ts`, unused delete dialog, `CakeTypeContext`, `NotificationContext`, non-functional header search
- [x] Server data in admin uses TanStack Query (categories, cake editor category list, media usage). `CakeContext`, `MediaContext` and `SocialMediaContext` stay: they hold unsaved editor form state, not server data
- [x] Search, filter and sort on admin tables (cakes: availability; media: gallery; socials and categories: search). Pagination on categories and socials now uses the server page count
- [x] Media delete shows which cakes use the image; alt text already editable
- [x] Creating a cake or media no longer makes duplicates on a second save, and new media no longer reuses a hard-coded UUID

## Phase 4: Public site
- [x] Home, cakes, gallery and contact are server components. They render per request from the Next data cache (60s), not build-time ISR, because the API is not reachable during `next build`. Admin saves call `revalidateTag("site")` so changes show at once
- [x] Cake list (`/cakes`) and cake detail page (`/cakes/[id]`) with allergens, category and price
- [x] `sitemap.xml` (includes every live cake), `robots.txt`, JSON-LD (`Bakery` on home, `Product` on cake pages)
- [x] Per-page titles (`%s | Crumb Code`), descriptions and canonical URLs; `error.tsx` and `global-error.tsx`
- [x] Public API only returns available cakes, gallery-flagged media and active social links (it returned all of them before)
- [x] Nav shows Cakes and Contact; the admin-only Login link is removed from the public header (login stays at `/auth/login`)
- Note: an unknown cake URL shows the 404 page with `noindex` but HTTP 200, because pages stream behind `loading.tsx`

## Phase 5: CI, tests, ops
- [ ] CI runs lint, typecheck, tests, `npm audit`, `dotnet list package --vulnerable`
- [ ] Backend integration tests for auth rules (anonymous gets 401 on admin routes)
- [ ] Scheduled off-host DB backups to S3 with a restore drill
- [ ] Image scanning (Trivy) and error tracking

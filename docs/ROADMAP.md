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
- [ ] Category edit page loads the cake editor and the API has no category update endpoint
- [ ] Remove dead code: `components/admin/posts/create/media/{columns,dataTable}.tsx`, media helpers in `actions/CakeType.ts`
- [ ] Replace `CakeContext`, `CakeTypeContext`, `MediaContext`, `NotificationContext`, `SocialMediaContext` with TanStack Query hooks
- [ ] Search, filter and sort on admin tables
- [ ] Media usage check before delete; alt text on media

## Phase 4: Public site
- [ ] Server-render home, gallery and cakes with ISR
- [ ] Cake detail page
- [ ] `sitemap.xml`, `robots.txt`, JSON-LD (`LocalBusiness`, `Product`)
- [ ] Per-page metadata and `error.tsx` boundaries

## Phase 5: CI, tests, ops
- [ ] CI runs lint, typecheck, tests, `npm audit`, `dotnet list package --vulnerable`
- [ ] Backend integration tests for auth rules (anonymous gets 401 on admin routes)
- [ ] Scheduled off-host DB backups to S3 with a restore drill
- [ ] Image scanning (Trivy) and error tracking

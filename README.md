# Join Group Link — Social Groups & Channels Directory + CRUD Admin Panel

A full-stack social groups and channels directory (WhatsApp, Arattai, Telegram, Discord, Signal, Facebook Groups, Slack, Reddit) with a persistent SQLite database, REST API, public submission/reporting flows, and an authenticated CRUD Admin Panel.

## Tech Stack
- **Runtime:** Node.js (v22+ / v24 LTS) using built-in `node:http`, `node:sqlite`, and `node:crypto` (zero external runtime dependencies)
- **Database:** SQLite (`data/directory.db`) with forward SQL migrations in `migrations/`
- **Frontend:** Tailwind CSS + Material Symbols + vanilla ES modules (`public/index.html`, `public/admin.html`)

## Quick Start

1. Optional: copy `.env.example` to `.env` and configure environment variables:
   ```bash
   cp .env.example .env
   ```
   > In `development`, `SESSION_SECRET` is auto-generated into `.secret` if omitted. In `production`, you must set `SESSION_SECRET` (32+ chars) and `COOKIE_SECURE=true` (when served behind HTTPS).

2. Start the server:
   ```bash
   npm start
   ```

3. Open in your browser:
   - **Public Directory:** `http://127.0.0.1:3000/`
   - **Admin CRUD Panel:** `http://127.0.0.1:3000/admin`

4. On your first visit to `/admin` (if `ADMIN_USERNAME` and `ADMIN_PASSWORD` were not set in `.env`), complete the **Create Admin Account** setup form.

## Features

### Public Directory (`/`)
- Live search and filtering by listing type (`Group` / `Channel`), platform, country, language, category, and `Verified only`
- Safe join preview modal with privacy warnings before opening external `https://` invite links
- Public **Submit Link** modal (auto-infers platform from URL, validates HTTPS invite URLs, queues submissions as `pending` for admin review)
- **Flag Dead Link** button on cards that logs a report for admin review

### CRUD Admin Panel (`/admin`)
- Cookie-based HMAC-SHA256 `HttpOnly` session auth with `scrypt` salted password hashing
- First-run admin creation UI or environment bootstrap (`ADMIN_USERNAME` / `ADMIN_PASSWORD`)
- KPI overview cards (`Active`, `Pending Review`, `Flagged Links`, `Verified Active`)
- Full **Create, Read, Update, Delete (CRUD)** operations with validation and duplicate-URL protection
- Moderation workflow: quick Approve, Verify/Unverify, Reject, Archive, Clear Flags, and Bulk Actions
- Pagination, sorting (`Recently Updated`, `Most Reported`, `Title A–Z`, `Oldest First`), and Audit Log history

## API Endpoints

- `GET /api/v1/health` — Server and database health check
- `GET /api/v1/listings` — Public active listings with filters and summary counts
- `POST /api/v1/listings/submit` — Public link submission (rate-limited, creates `pending` record)
- `POST /api/v1/listings/:id/report` — Public dead/spam link report (rate-limited)
- `GET /api/v1/auth/status`, `POST /api/v1/auth/setup`, `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`
- `GET /api/v1/admin/stats` — Dashboard counts (authenticated)
- `GET /api/v1/admin/listings` — Paginated admin listing table with status/flagged filters (authenticated)
- `GET /api/v1/admin/listings/:id` — Single listing details + open report history (authenticated)
- `POST /api/v1/admin/listings` — Create listing (authenticated)
- `PUT /api/v1/admin/listings/:id` — Full update + optional flag resolution (authenticated)
- `PATCH /api/v1/admin/listings/:id/status` — Quick status/verification/flag actions (authenticated)
- `DELETE /api/v1/admin/listings/:id` — Permanent delete (authenticated)
- `POST /api/v1/admin/listings/bulk` — Bulk approve, verify, unverify, clear flags, archive, or delete (authenticated)
- `GET /api/v1/admin/audit-logs` — Recent admin & moderation audit entries (authenticated)

## SEO & Server-Rendered Routes

- `GET /robots.txt` & `GET /sitemap.xml` (`/sitemap-pages.xml`, `/sitemap-groups.xml`, `/sitemap-guides.xml`)
- Programmatic SSR hubs (indexable only when meeting `min_listings_threshold`): `/india/`, `/india/tamil/`, `/india/hindi/`, `/whatsapp-groups/`, `/whatsapp-channels/`, `/telegram-groups/`, `/arattai-groups/`
- Individual SSR community detail pages: `/group/<slug>-<id>/` (with `301` canonical redirect and `BreadcrumbList` JSON-LD)
- `GET /healthz` — Lightweight health probe

## Production Deployment

1. Set production environment variables:
   ```env
   NODE_ENV=production
   HOST=0.0.0.0
   PORT=3000
   DB_PATH=/app/data/directory.db
   PUBLIC_BASE_URL=https://joingrouplinks.in
   SESSION_SECRET=<at-least-32-random-characters>
   COOKIE_SECURE=true
   TRUST_PROXY=true
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=<strong-initial-password>
   ```
2. Run preflight validation before booting:
   ```bash
   npm run preflight
   ```
3. Or build & run with Docker:
   ```bash
   docker build -t join-group-link .
   docker run -d -p 3000:3000 --env-file .env -v jgl_data:/app/data join-group-link
   ```
4. Serve behind an HTTPS reverse proxy (Nginx / Caddy / Cloudflare) forwarding `X-Forwarded-For` and `X-Forwarded-Proto`. Back up `/app/data/directory.db` regularly via SQLite online backup or volume snapshots.

## Running Tests

```bash
npm test
```

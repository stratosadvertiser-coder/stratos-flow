# StratosFlow — Internal Ticketing System

A lightweight internal support ticketing system with **email + Google sign-in**, **role-based dashboards** (User / Admin / Super Admin), and a fully **admin-customizable workflow engine**.

## Stack

- **Next.js 15** App Router — one codebase for frontend + API
- **NextAuth v5** (Credentials + optional Google OAuth)
- **Prisma + SQLite** — zero-config DB; swap to PostgreSQL by changing one line
- **Tailwind CSS** — clean, fast UI
- **TypeScript** — throughout
- **bcryptjs** — password hashing

## Quick start

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Or one-shot: `npm run setup`.

Open http://localhost:3000 — you'll be redirected to `/login`.

### Seeded accounts (password is `password123` for all)

| Email                  | Name            | Role          |
| ---------------------- | --------------- | ------------- |
| super@stratos.test     | Sadie Super     | Super Admin   |
| admin@stratos.test     | Arjun Admin     | Admin         |
| ella@stratos.test      | Ella Employee   | User          |
| miguel@stratos.test    | Miguel User     | User          |
| jamie@stratos.test     | Jamie Jones     | User          |

Reset + reseed any time: `npm run db:reset`

## Auth setup

All auth config lives in `.env`:

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="replace-me-with-a-long-random-string"  # generate with: openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"

# Optional: Google OAuth — leave empty to hide the Google button
AUTH_GOOGLE_ID=""
AUTH_GOOGLE_SECRET=""

# Optional: force these emails to be Super Admin on first signup (comma-separated)
SUPER_ADMIN_EMAILS=""
```

### Google sign-in

1. Go to https://console.cloud.google.com/apis/credentials
2. Create an OAuth 2.0 Client ID (Web application)
3. Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Paste the client ID and secret into `.env`
5. Restart `npm run dev`

The "Continue with Google" button appears automatically once both env vars are set.

### Role assignment

- **First user to sign up** (by either email/password or Google) → promoted to `super_admin` automatically.
- Emails listed in `SUPER_ADMIN_EMAILS` → also promoted to `super_admin` on their first signup.
- Any subsequent signup → `user` by default.
- A **Super Admin** can change anyone's role under `/admin/users`.

## Roles & visibility

| Role          | Dashboard                                                    | Ticket access                               | Can edit workflows | Can change roles |
| ------------- | ------------------------------------------------------------ | ------------------------------------------- | ------------------ | ---------------- |
| `user`        | Personal — KPIs + sortable table of **their own** tickets    | Own tickets only; can comment                | No                 | No               |
| `admin`       | Admin — 3 sortable tables: **To Do / In Progress / Done**    | Every ticket; full workflow actions         | Yes                | No               |
| `super_admin` | Same as Admin                                                | Same as Admin                               | Yes                | Yes              |

## The simplified ticket form

The public form has only **5 visible fields** — everything else is auto-populated or admin-set after submit:

| Field              | Required | Notes                                                                          |
| ------------------ | -------- | ------------------------------------------------------------------------------ |
| Subject            | ✅       | One-line summary                                                               |
| Description        | —        | Optional detail                                                                |
| Type of request    | ✅       | Workflow selector (Complaint / Refund / Delivery / Tech Support / custom)      |
| Priority           | —        | Defaults to `normal`                                                           |
| Order ID           | —        | Optional                                                                       |
| Product            | —        | Optional                                                                       |

**Auto-filled from the session** (never shown as form inputs):
- `customerName` ← user's name
- `customerContact` ← user's email
- `creatorUserId` ← user's account
- `sourceChannel` ← `"website"`
- Created-by audit trail ← user's name

**Admin-only fields** (only visible after creation, on the ticket detail page):
- Assignee, priority changes, internal notes, transition buttons

## Pages

| Path                            | Access        | Purpose                                                         |
| ------------------------------- | ------------- | --------------------------------------------------------------- |
| `/login`                        | Public        | Email/password + optional Google                                |
| `/signup`                       | Public        | Create an account                                               |
| `/`                             | Any user      | Role-aware dashboard (user tickets vs admin 3-table view)       |
| `/tickets`                      | Any user      | Sortable table — own for users, all for admins                  |
| `/tickets/new`                  | Any user      | Simplified submit form                                          |
| `/tickets/[id]`                 | Owner + admin | Detail, comments, activity; transition buttons visible to admin |
| `/tickets/board`                | Admin only    | Kanban per workflow                                             |
| `/admin`                        | Admin only    | Admin home                                                      |
| `/admin/workflows`              | Admin only    | Manage workflows                                                |
| `/admin/workflows/[id]`         | Admin only    | Edit statuses + transitions                                     |
| `/admin/staff`                  | Admin only    | Staff directory (assignees)                                     |
| `/admin/users`                  | Admin view / Super Admin manage | Accounts + role changes                       |
| `/reports`                      | Admin only    | KPIs and per-workflow / per-assignee / per-priority bars        |

## Sortable tables

Every list table — user dashboard, admin dashboard, All Tickets, Users — has clickable column headers (▲▼). Click once to sort ascending, again to flip to descending. State is per-table and persists while you're on the page.

## API

| Method | Path                                        | Auth             | Description                          |
| ------ | ------------------------------------------- | ---------------- | ------------------------------------ |
| POST   | `/api/auth/signup`                          | Public           | Create account (email/password)      |
| GET/POST | `/api/auth/[...nextauth]`                 | Public           | NextAuth endpoints                   |
| GET    | `/api/tickets`                              | User (own only) / Admin (all) | List + filters         |
| POST   | `/api/tickets`                              | Any user         | Create (fields auto-filled)          |
| GET    | `/api/tickets/:id`                          | Owner / Admin    | Detail                               |
| PATCH  | `/api/tickets/:id`                          | Owner / Admin    | Owner can edit subject/desc; admin can edit everything |
| DELETE | `/api/tickets/:id`                          | Admin            | Delete                               |
| GET    | `/api/tickets/:id/transitions`              | Admin            | Available buttons                    |
| POST   | `/api/tickets/:id/transitions`              | Admin            | Apply a transition                   |
| POST   | `/api/tickets/:id/comments`                 | Owner / Admin    | Post comment (internal only if admin)|
| GET    | `/api/workflows`                            | Any user         | List workflows for form              |
| POST   | `/api/workflows`                            | Admin            | Create workflow                      |
| GET    | `/api/workflows/:id`                        | Admin            | Details + statuses + transitions     |
| PATCH  | `/api/workflows/:id`                        | Admin            | Rename/describe/activate             |
| DELETE | `/api/workflows/:id`                        | Admin            | Delete (if unused)                   |
| POST   | `/api/workflows/:id/statuses`               | Admin            | Add status                           |
| PATCH  | `/api/workflows/:id/statuses`               | Admin            | Reorder statuses                     |
| PATCH  | `/api/statuses/:id`                         | Admin            | Edit status                          |
| DELETE | `/api/statuses/:id`                         | Admin            | Delete (if unused)                   |
| POST   | `/api/workflows/:id/transitions`            | Admin            | Add transition button                |
| PATCH  | `/api/transitions/:id`                      | Admin            | Edit button                          |
| DELETE | `/api/transitions/:id`                      | Admin            | Delete button                        |
| GET    | `/api/staff`                                | Any user         | For assignee dropdowns               |
| POST   | `/api/staff`                                | Admin            | Add staff                            |
| PATCH  | `/api/staff/:id`                            | Admin            | Edit                                 |
| DELETE | `/api/staff/:id`                            | Admin            | Delete                               |
| GET    | `/api/users`                                | Admin            | List users                           |
| PATCH  | `/api/users/:id`                            | Super Admin      | Change role / isActive               |
| DELETE | `/api/users/:id`                            | Super Admin      | Delete account (if no tickets)       |

## Folder structure

```
/app
  layout.tsx               # Root — <html> + SessionProvider
  globals.css
  (app)/                   # Route group wrapped by auth-gated shell + side nav
    layout.tsx             # Calls requireUser(); redirects to /login if no session
    page.tsx               # Dashboard — branches on user.role
    tickets/...
    admin/
      page.tsx
      workflows/...
      staff/page.tsx
      users/page.tsx
    reports/page.tsx
  (auth)/                  # Route group — login/signup, no side nav
    layout.tsx
    login/page.tsx
    signup/page.tsx
  api/
    auth/[...nextauth]/route.ts
    auth/signup/route.ts
    tickets/...            # access-controlled
    workflows/...          # admin-only
    statuses/[id]/...
    transitions/[id]/...
    staff/...
    users/...               # super-admin mutations
/components
  auth/                    # login-form, signup-form
  nav/side-nav.tsx         # renders differently by role; shows user chip + sign out
  ui/                      # Button, Input, Card, StatusChip
  ticket/                  # sortable-table, list, board, new, detail clients
  admin/                   # workflow editor, staff manager, users manager
/lib
  db.ts                    # Prisma singleton
  auth-helpers.ts          # getSessionUser, requireUser, requireAdmin, isAdmin
  api-guards.ts            # guardAdmin, guardSuperAdmin for route handlers
  utils.ts                 # cn(), priorities, channels, formatters
  ticket-number.ts         # TCK-00001 generator
  transitions.ts           # The transition engine
auth.ts                    # NextAuth w/ Prisma adapter + Credentials + Google
auth.config.ts             # Edge-safe config used by middleware
middleware.ts              # Authorization gate for all non-public routes
/prisma
  schema.prisma            # + User/Account/Session/VerificationToken
  seed.ts                  # + sample login users
```

## Architecture notes

- **JWT session strategy.** Keeps middleware edge-safe — the token carries `role`, so we can gate routes without a DB hit per request.
- **Split auth config.** `auth.config.ts` is edge-safe (no Prisma). `auth.ts` layers the Prisma adapter + real Credentials.authorize on top. Middleware uses only the edge-safe half.
- **Defense in depth.** Middleware guards URLs. `requireUser` / `requireAdmin` guard server components. `guardAdmin` / `guardSuperAdmin` guard API routes. The ticket API also filters by `creatorUserId` for non-admins — even if something else slipped, users can't see others' tickets.
- **Dynamic transition engine.** Unchanged — admin edits in `/admin/workflows/[id]` immediately affect the next button click. See `lib/transitions.ts`.

## Future upgrades (architected-for, not implemented)

- **Email verification / password reset** — add `@auth/core/providers/email` + an SMTP host
- **SLA timers + email notifications** — add `slaDeadline` to `Ticket` + a cron
- **Facebook Messenger / email-to-ticket** — inbound webhook → `POST /api/tickets` with a system user
- **Automation rules** — new `AutomationRule` table, evaluated inside `applyTransition`
- **Attachments** — wire `/api/tickets/:id/attachments` (S3 or local `public/uploads`)
- **Audit trail per actor** — already captured via `TicketActivity.actorName`; swap to `actorUserId` when convenient
- **AI-assisted replies** — call Claude API from the comment composer

## MVP success criteria — what works today

✅ Email + password signup/login
✅ Optional Google OAuth (enable via env)
✅ Three roles: user / admin / super_admin
✅ User dashboard shows **only their own** tickets with sortable columns
✅ Admin dashboard shows **3 separate sortable tables**: To Do / In Progress / Done
✅ All tables (user + admin + Users admin page) are sortable by every column
✅ **Simplified form** — 5 visible fields; customer name/contact/channel/creator auto-filled from session
✅ Admin can still customize workflows, statuses, and action buttons at runtime
✅ Transition buttons visible only to admins — users only see status + comments
✅ Middleware + server + API level authorization (defense in depth)
✅ Users cannot see other users' tickets via URL guessing or direct API calls

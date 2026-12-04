# Tafole

[![CI](https://github.com/kabelomathapo6-lab/Tafole/actions/workflows/ci.yml/badge.svg)](https://github.com/kabelomathapo6-lab/Tafole/actions/workflows/ci.yml)

**Remove the waiting, not the waiter.** Tafole lets restaurant guests order and call for service from a QR code at the table, while the kitchen sees orders live and the waiter stays in charge.

| | |
|---|---|
| **Live app** | https://tafole.vercel.app (staff sign in: https://tafole.vercel.app/login) |
| **Stitch designs** | https://stitch.google.com/projects/16023701479920816221 |
| **Test logins** | Manager `manager@tafole.test`, waiter `waiter@tafole.test`, kitchen `kitchen@tafole.test`. Password: `Test2026`. Guests need no login: scan any table QR code. |

These are demo accounts for a demo restaurant ("Tafole Demo Kitchen"). To try the guest side, sign in as the manager, open **Tables**, and open a table's QR address on your phone.

## Documents

- [Business overview](BUSINESS.md): problem, customer, solution, impact, pricing, go-to-market, competitors
- [Product requirements (PRD)](docs/PRD.md)
- [Stitch design exports](docs/designs/)
- [Implementation plan](IMPLEMENTATION_PLAN.md)

## Screenshots

| Guest: menu and cart | Guest: live order status |
|---|---|
| ![Guest menu](docs/screenshots/guest-menu.png) | ![Guest order status](docs/screenshots/guest-order-status.png) |

| Waiter: floor view | Kitchen display |
|---|---|
| ![Waiter floor](docs/screenshots/waiter-floor.png) | ![Kitchen display](docs/screenshots/kitchen-display.png) |

| Manager: menu | Manager: analytics |
|---|---|
| ![Manager menu](docs/screenshots/manager-menu.png) | ![Manager analytics](docs/screenshots/manager-analytics.png) |

## What it does

| Role | Signs in? | What they do |
|---|---|---|
| **Guest** | No (anonymous session per table) | Scan the table's QR code, browse the menu, order with notes and allergy info, follow the order live, call the waiter, ask for the bill |
| **Waiter** | Yes | See every table's state, confirm, edit or cancel new orders, serve ready food, answer call-waiter and bill requests |
| **Kitchen** | Yes | See confirmed orders on a three-column board (New, Preparing, Ready), with timers that turn amber then red |
| **Manager** | Yes | Everything above, plus menu and availability, tables and printable QR codes, staff accounts and roles, analytics |

The five Must features from the [PRD](docs/PRD.md): QR ordering, call waiter and request bill, live kitchen display, waiter table view, manager console.

## Architecture

```mermaid
flowchart LR
  subgraph Devices
    G["Guest phone<br/>scan QR, no account"]
    W["Waiter phone or tablet"]
    K["Kitchen display"]
    M["Manager laptop"]
  end
  subgraph Vercel["Vercel: Next.js app"]
    P["Pages and PWA"]
    X["proxy.ts<br/>role redirects"]
    A["API route /api/staff<br/>server only"]
  end
  subgraph Supabase
    AU["Auth<br/>staff and anonymous guests"]
    DB[("Postgres<br/>RLS on every table")]
    RT["Realtime"]
  end
  G --> P
  W --> P
  K --> P
  M --> P
  P -->|"publishable key and the user's session"| DB
  P --> AU
  P -->|"subscribe"| RT
  DB --> RT
  A -->|"secret key, only after checking the caller is a manager"| AU
```

An order moves through these states. A database trigger rejects any other jump.

```mermaid
stateDiagram-v2
  [*] --> placed: guest orders
  placed --> confirmed: waiter confirms
  placed --> cancelled: waiter cancels
  confirmed --> preparing: kitchen starts
  confirmed --> cancelled: waiter cancels
  preparing --> ready: kitchen marks ready
  ready --> served: waiter serves
  served --> [*]
  cancelled --> [*]
```

### How permissions are enforced

Permissions live in the database, not in the screens. The app talks to Supabase with the signed-in person's own session, and Postgres Row Level Security decides what each request may read or change.

- **Restaurant isolation:** staff only ever see rows from their own restaurant.
- **Roles:** only managers change the menu, tables and staff. Kitchen staff may only move an order from confirmed to preparing to ready. Waiters may edit an order's items only while it is still new.
- **Guests:** a guest sees only their own open table session. Guests cannot write to the orders tables directly. They call three database functions (`start_table_session`, `place_order`, `create_service_request`) that check the session and look prices up on the server, so a phone cannot send its own prices.
- **Staff accounts:** creating a login needs the secret key, so it happens in a server-only API route that first checks the caller is a manager and forces the new person into the caller's own restaurant.
- **Safety nets:** a trigger stops a restaurant losing its last manager, and `proxy.ts` only redirects people to the right screen (it is not the security layer).
- **Proof:** 43 database permission tests (pgTAP) cover each rule above and run on every pull request.

## Tech stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4, design tokens from the Stitch designs, Plus Jakarta Sans and Inter |
| Backend | Supabase: Postgres, Auth (email and anonymous), Realtime, Row Level Security |
| Hosting | Vercel (production from `main`, a preview for every pull request) |
| Tests | Vitest and Testing Library, pgTAP for the database, Playwright |
| CI | GitHub Actions: lint, typecheck, tests and build, plus database tests on a fresh local Supabase |

## Run it locally

You need Node.js 22 or newer, Git, and [Docker Desktop](https://www.docker.com/products/docker-desktop/) (it runs a local copy of Supabase). Commands are for PowerShell.

```powershell
git clone https://github.com/kabelomathapo6-lab/Tafole.git
cd Tafole
npm ci
npx supabase start
```

`npx supabase start` prints a **Project URL**, a **Publishable** key and a **Secret** key for your local stack. Create `.env.local` in the project root (it is gitignored):

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<the Publishable key>
SUPABASE_SERVICE_ROLE_KEY=<the Secret key>
```

Add the demo data (a restaurant, three staff accounts, 12 tables and a 19-item menu). The secret key and password stay in your terminal session only:

```powershell
$env:SUPABASE_SERVICE_ROLE_KEY = Read-Host "Secret key"
$env:SEED_PASSWORD = Read-Host "Password for the demo logins"
npm run seed
Remove-Item Env:SUPABASE_SERVICE_ROLE_KEY, Env:SEED_PASSWORD
```

Start the app and open http://localhost:3000/login:

```powershell
npm run dev
```

Stop the local database with `npx supabase stop`. To point the app at your own hosted Supabase project instead, put that project's URL and keys in `.env.local`, run `npx supabase link --project-ref <ref>` and `npx supabase db push --remote`, and turn on anonymous sign-ins under Authentication in the dashboard.

### Settings

| Variable | Used for | Where it is safe |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project address | Browser and server |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public key; access is limited by Row Level Security | Browser and server |
| `SUPABASE_SERVICE_ROLE_KEY` | Creating and removing staff logins, seeding | **Server only.** Never commit it, never prefix it with `NEXT_PUBLIC_` |

## Run the tests

```powershell
npm test               # unit and component tests (Vitest)
npm run lint
npm run typecheck
npm run build
npx supabase start     # then, for the database permission tests:
npx supabase test db
npx playwright install chromium   # once
npm run e2e:local      # end-to-end order flow on a local Supabase (needs Docker)
```

CI runs all of this on every pull request: lint, typecheck, unit tests and build; the database permission tests on a fresh local Supabase; and the end-to-end tests, in which a guest, a waiter, a kitchen user and a manager work through a full order, a waiter call and a bill request in separate browser sessions. A migration that only works on an old database fails the database job.

## Accessibility

- Text and button colours meet the WCAG AA contrast ratio of 4.5:1. A test reads the real colour tokens and fails if one drops below it.
- Keyboard focus has a clearly visible ring, tap targets are at least 44px, and animations are switched off for people who ask for reduced motion.
- Dialogs and drawers are labelled, trap focus and close with Escape, and on the guest screens the order confirmation, order progress and call or bill status are announced to screen readers as they change.
- Not yet audited with a screen reader on a real device, which would be the next step.

## Project structure

```
src/app/            pages: / (landing), /login, /t/[token] (guest), /waiter, /kitchen, /manager/*, /api/staff
src/components/     ui/ (design system), guest/, staff/, manager/, auth/
src/lib/            data access, pure logic and their tests
supabase/           migrations/ and tests/database/ (pgTAP)
scripts/            seed script
docs/               PRD and Stitch design exports
```

## Known issues and limits

- **Staff passwords:** a new staff account gets a temporary password that the manager shares. There is no email invite or forced password change yet, because email delivery is not set up.
- **No menu photos:** the Stitch designs show dish photos. Items currently show name, description, price and availability. Image upload needs a Storage bucket and policies.
- **Supabase Security Advisor** shows 13 informational warnings. They are by design: the three guest functions must be callable by signed-in users (guests are anonymous users), and the tables' policies apply to them.
- **Guest sign-in abuse:** anonymous sign-ins use Supabase's default rate limits. For production, add CAPTCHA.
- **QR codes** point at the site address they were generated on, so print them from the live site. Resetting a table's QR code stops the old printed one working.
- **Analytics** are calculated in the browser from the orders in the chosen date range. That is fine for one restaurant, and would move into a database function at scale.
- **Kitchen edits:** the kitchen role is limited to valid status changes, but could still edit an order's notes field through the API.
- **Design extras not in version 1:** the Stitch designs also show dish photos, a search box, dietary tags, a bill breakdown with VAT and tip, and filter chips on the waiter screen. The PRD left them out of day one.
- **Out of scope by design:** payments, split bills, delivery, loyalty, several locations, native apps (see the PRD).
- **One environment:** the hosted project is a single demo environment, with no separate staging.

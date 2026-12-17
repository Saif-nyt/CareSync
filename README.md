# CareSync — Next-Gen Telehealth & Specialist Care Booking Platform (Client)

The Next.js client for **CareSync**, a role-based healthcare booking platform that connects
patients with credential-verified doctors and clinics. Every screen reads and writes real data from
the CareSync API — there are no mock doctors, fabricated reviews or placeholder metrics.

---

## Live deployment

| Surface | URL |
| --- | --- |
| Frontend (Vercel project) | https://care-sync-theta.vercel.app |
| Local frontend | http://localhost:3000 |
| Local API | http://localhost:5001 |
| Public API deployment | Pending — requires a hosted MongoDB Atlas database and production API environment variables |

Local full-stack development is the verified configuration in this repository. When a public API is
deployed, set `NEXT_PUBLIC_AUTH_URL` to that origin in the Vercel project and redeploy.

---

## Test credentials

Demo accounts present in the development database. All use the password policy (minimum 6
characters, at least one uppercase and one lowercase letter).

| Role | Email | Password | What to explore |
| --- | --- | --- | --- |
| **Admin** | `admin@caresync.com` | `Admin@1234` | Verification queues, users, departments, appointments, analytics, support inbox, audit log |
| **Doctor / Operator** | `dr.river.491730@example.com` | `Password123` | Professional profile, schedule, patient queue, clinical notes, prescriptions, analytics |
| **Patient** | `rina.92085@example.com` | `Password123` | Appointments, booking, records, saved specialists, reviews, profile settings |

> Demo credentials for evaluation only — rotate or remove them before real use. Google sign-in and
> avatar uploads show honest "unavailable" messages unless the API has `GOOGLE_CLIENT_ID`/`SECRET`
> and `IMGBB_API_KEY` configured.

---

## Key features

- **Public site** — homepage, specialist catalogue with composable filters (query, department,
  location, fee range, mode, sort), specialist profiles with availability and reviews, verified
  clinic directory and clinic profiles with affiliated practitioners, departments, about and contact
  pages, all rendered from the live API.
- **Authentication** — sign-in, patient/doctor/clinic registration, Google sign-in when enabled,
  role-aware post-login redirects, and a one-shot session confirmation before redirecting guests.
- **Patient dashboard** — overview, upcoming/past/all appointments with status badges, cancellation
  with a reason (using an accessible confirmation dialog), booking, medical profile, symptom log,
  consultation notes, prescriptions and saved specialists.
- **Operator dashboard (doctor)** — practice overview, availability schedule (create/remove slots
  with collision errors surfaced), patient queue with status transitions, consultation notes and
  prescriptions, professional profile with credential links, and practice analytics.
- **Clinic workspace** — clinic profile editor (name, description, address, contact, hours,
  facilities) with verification status, reviewer notes, resubmission after rejection, and a
  restricted navigation that omits clinical tools.
- **Admin dashboard** — practitioner and clinic verification queues, user search/role changes/
  suspension, department management, appointment oversight, platform analytics, support inbox and
  audit log.
- **Profile settings** — account details, bio, phone and avatar upload with honest error reporting.
- **UX & accessibility** — responsive layout from 375px upward, visible focus states, semantic
  landmarks, accessible dialogs, loading/empty/error states everywhere, toasts instead of browser
  `alert`/`confirm`/`prompt`, and reduced-motion-friendly interaction styling.
- **Accuracy** — payment and AI features are intentionally out of scope for this build; analytics
  marks payment revenue as unavailable rather than displaying fabricated figures.

---

## Tech stack

- **Next.js 16** (App Router, Cache Components, React Compiler, Turbopack)
- **React 19** + **TypeScript**
- **Tailwind CSS v4** with custom design tokens (`src/app/globals.css`)
- **Better Auth** client for sessions
- **Zod** shared validation
- **Lucide** icons

---

## Local setup

### Prerequisites

- Node.js 20 or newer
- The CareSync API running at `http://localhost:5001` with MongoDB (see the backend repository
  README)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create `.env.local` (or `.env`) in this project:

```bash
NEXT_PUBLIC_AUTH_URL=http://localhost:5001
# Optional override if the API lives elsewhere:
# NEXT_PUBLIC_API_URL=http://localhost:5001
```

`NEXT_PUBLIC_AUTH_URL` is the public origin of the CareSync API and is called directly from the
browser. Never put server secrets in `NEXT_PUBLIC_*` variables.

### 3. Run the app

```bash
npm run dev       # development server on http://localhost:3000
# or
npm run build
npm start
```

Open **http://localhost:3000** (use `localhost`, not `127.0.0.1`, so Better Auth origins and
cookies match the API's CORS configuration).

### 4. Quality checks

```bash
npx tsc --noEmit   # TypeScript check
npm run lint       # ESLint
npm run build      # production build
```

---

## Routes

| Area | Routes |
| --- | --- |
| Public | `/`, `/specialists`, `/specialists/[id]`, `/clinics`, `/clinics/[id]`, `/departments`, `/about`, `/contact` |
| Auth | `/login`, `/register` (`?type=doctor` / `?type=clinic` pre-selects account type) |
| Account | `/dashboard`, `/dashboard/settings`, `/dashboard/onboarding` |
| Patient | `/dashboard/patient`, `/dashboard/patient/appointments`, `/dashboard/patient/appointments/[id]`, `/dashboard/patient/records`, `/dashboard/patient/saved` |
| Operator (doctor) | `/dashboard/operator`, `/dashboard/operator/queue`, `/dashboard/operator/schedule`, `/dashboard/operator/profile`, `/dashboard/operator/analytics` |
| Admin | `/dashboard/admin`, `/dashboard/admin/verifications`, `/dashboard/admin/clinics`, `/dashboard/admin/users`, `/dashboard/admin/departments`, `/dashboard/admin/appointments`, `/dashboard/admin/analytics`, `/dashboard/admin/messages`, `/dashboard/admin/audit` |

Client-side guards keep users out of other roles' workspaces, while the API remains the authority
on every request.

---

## Project structure

```text
src/
├── app/                    # App Router pages and layouts
├── components/
│   ├── admin/              # Admin verification, users, departments, appointments, analytics, inbox, audit
│   ├── auth/               # Sign-in and registration forms
│   ├── booking/            # Slot booking panel
│   ├── common/             # Logo, icons, star rating, social icons
│   ├── contact/            # Support ticket form
│   ├── dashboard/          # Role-guarded shell, nav map, shared panels
│   ├── home/               # Homepage sections
│   ├── layout/             # Header, footer, navigation, user menu
│   ├── onboarding/         # Patient → provider onboarding
│   ├── operator/           # Doctor and clinic workspaces
│   ├── patient/            # Patient dashboard panels
│   ├── profile/            # Account profile settings
│   ├── providers/          # Toast provider
│   ├── specialists/        # Catalogue browser, cards, save button
│   └── ui/                 # Design-system primitives (button, card, dialog, inputs…)
├── data/                   # Navigation and site copy
├── hooks/                  # Sign-out helpers
└── lib/                    # API client, typed endpoints, roles, session, formatting, async-data hook
```

The single API client lives in `src/lib/api.ts`; components call typed functions from
`src/lib/endpoints.ts` instead of calling `fetch` directly. Public server pages use
`src/lib/server-api.ts` so an unreachable API renders an honest empty/error state rather than
throwing.

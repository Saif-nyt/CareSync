# CareSync — Next-Gen Telehealth & Specialist Care Booking Platform (Client)

The Next.js client for **CareSync**, a role-based healthcare booking platform that connects
patients with credential-verified doctors and clinics. Every screen reads and writes real data from
the CareSync API — there are no mock doctors, fabricated reviews or placeholder metrics.

---

## Live deployment

| Surface | URL |
| --- | --- |
| Frontend (Vercel production) | https://care-sync-h.vercel.app (`https://care-sync-theta.vercel.app` redirects to the same deployment) |
| Backend API (Vercel production) | https://care-sync-server-gcg4.vercel.app |
| API health check | https://care-sync-server-gcg4.vercel.app/api/health |
| Local frontend | http://localhost:3000 |
| Local API | http://localhost:5001 |

The deployed frontend is built with `NEXT_PUBLIC_AUTH_URL=https://care-sync-server-gcg4.vercel.app`
and the production API allows both frontend origins for credentialed CORS/auth requests. Local
full-stack development runs against the sibling API at `http://localhost:5001`.

---

## Demo access

The deployed environment includes dedicated **synthetic demo accounts** for each role so evaluators
can sign in and test every workflow. These are demo credentials only; passwords are stored only as
Better Auth hashes by the API and are never reused for real accounts.

| Role | Email | Password | What to explore |
| --- | --- | --- | --- |
| **Admin** | `admin@caresync.com` | `Admin@1234` | Verification queues + badge visibility toggle, users, departments, appointments, analytics, transactions, support inbox, audit log |
| **Doctor / Operator** | `doctor@caresync.com` | `Doctor@1234` | Verified non-demo practitioner (Dr River Rahman, Cardiology, ৳1,200): professional profile, availability, schedule queue, explicit attendance check-in, patient medical history, clinical notes with attachments, prescriptions, analytics |
| **Patient** | `rina.92085@example.com` | `Password123` | Appointments, real Stripe test-mode checkout (BDT 1,200.00), payment history + PDF invoice, records/attachments, medical profile + symptom log, saved specialists, AI Health Assistant, reviews, profile settings |

Locally, create your own patient or doctor account from the Register page; an administrator is
provisioned by the API from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in its untracked `.env`. Passwords
must be at least 6 characters with at least one uppercase and one lowercase letter.

> Rotate or replace these demo credentials before real clinical use. Google sign-in, avatar
> uploads and the AI Health Assistant are enabled on the production API when their server-side keys
> are configured; locally they require those values in the API's `.env`.

---

## Key features

- **Public site** — homepage with an animated hero search, dynamic featured specialists and
  department browsing, a **live trust metrics banner and patient testimonial slider** driven by
  `GET /api/public/trust` (genuine approved reviews only, honest zero-data states), a 4-step
  "How CareSync works" section; specialist catalogue with composable filters (query, department,
  location, fee range, mode, sort), specialist profiles with availability and reviews, verified
  clinic directory and clinic profiles with affiliated practitioners, departments, and an About
  page covering vision and mission, a **Clinical Advisory & Governance** framework (five planned
  oversight areas, with advisory appointments explicitly marked pending — no invented advisers),
  a **Medical Centres & Healthcare Network** directory driven by the live public clinic API with
  loading, empty, error and retry states (labels distinguish verified clinics, listed centres and
  pending partnerships — no invented partners), eight core clinical standards with an honest
  certification disclaimer, a "How CareSync works" recap and a closing specialist CTA, plus a
  contact page.
- **Dark / light theme** — header theme toggle with persisted preference (`localStorage`), system
  `prefers-color-scheme` detection, a pre-paint init script (no flash) and accessible controls on
  desktop and mobile.
- **Role-aware account menu** — authenticated dropdown and mobile panel show shortcuts per verified
  session role: patient (Dashboard, My Appointments, Saved Specialists, Profile Settings, Sign Out),
  doctor/operator (Dashboard, Schedule Queue, Manage Availability, Profile Settings, Sign Out) and
  admin (Dashboard, Manage Users, Manage Specialists, Appointments, Payments, Profile Settings,
  Sign Out).
- **Registration with optional profile image URL** — validated client- and server-side (absolute
  `http(s)` image link only), shown in the account avatar and Profile Settings alongside ImgBB
  uploads.
- **Admin badge visibility toggle** — administrators can hide/show the public "Verified" badge on a
  verified practitioner with confirmation, toast and audit logging; verification status and badge
  visibility stay separate.
- **AI specialist recommendations** — standard (non-emergency) assistant replies that identify a
  department render verified, bookable specialist cards with fee, rating, real available slots and
  profile/booking links.
- **Authentication** — sign-in, patient/doctor/clinic registration, Google sign-in when enabled,
  role-aware post-login redirects, and a one-shot session confirmation before redirecting guests.
- **Patient dashboard** — overview, upcoming/past/all appointments with status badges, cancellation
  with a reason (using an accessible confirmation dialog), booking, medical profile, symptom log,
  consultation notes with secure attachment downloads, prescriptions, saved specialists, payment
  history and printable receipts plus a **downloadable server-generated PDF invoice** (CareSync
  branding, doctor registration number, booking reference, Stripe transaction id, fee, currency,
  status and payment date).
- **Operator dashboard (doctor)** — practice overview, availability schedule (create/edit/remove
  slots with collision errors surfaced and an optional **clinic affiliation** selector limited to
  authorised verified clinics), patient queue with status transitions, an explicit idempotent
  **Mark attendance** check-in with recorded timestamp, a **Patient medical history** panel
  (shared profile and symptom log, with loading, empty, error and access-denied states) served by
  a doctor-scoped API, consultation notes with optional encrypted-at-rest-in-MongoDB attachments
  and prescriptions, professional profile with credential links, and practice analytics.
- **Clinic workspace** — clinic profile editor (name, description, address, contact, hours,
  facilities) with verification status, reviewer notes, resubmission after rejection, and a
  restricted navigation that omits clinical tools.
- **Stripe payments** — after booking, the patient continues to `/checkout?appointmentId=…` and is
  redirected to Stripe-hosted Checkout (card details never touch CareSync). `/payment/success`
  waits for the backend webhook-verified status before confirming payment, while
  `/payment/cancel` and `/payment/fail` explain that no payment was confirmed and offer a retry.
  Patients see accurate payment badges on appointments, transaction history and printable receipts;
  admins get a transaction audit screen and real verified revenue in analytics.
- **Admin dashboard** — practitioner and clinic verification queues with a separate verification
  badge visibility toggle, user search/role changes/suspension, department management, appointment
  oversight, transaction audit, platform analytics, support inbox and audit log.
- **Profile settings** — account details, bio, phone and avatar upload with honest error reporting.
- **AI Health Assistant** — a patient-only chat workspace at `/assistant` (also linked from the
  primary navigation and patient dashboard) backed by the CareSync API's Gemini integration.
  Features a welcome state with suggested prompts, conversation history with owner-only delete
  confirmation, multi-turn context, typing indicator, auto-scroll, keyboard-friendly composer,
  retry actions for transient failures, a distinct urgent-guidance treatment for possible
  emergencies, edit-message handling for safety-blocked replies, an explicit "Not sent" state for
  failed optimistic messages, a standing medical disclaimer and responsive desktop/mobile
  layouts. The browser never sees `GEMINI_API_KEY`; all provider calls go through the Express API.
- **UX & accessibility** — responsive layout from 375px upward, visible focus states, semantic
  landmarks, accessible dialogs, loading/empty/error states everywhere, toasts instead of browser
  `alert`/`confirm`/`prompt`, and reduced-motion-friendly interaction styling.
- **Accuracy** — payments are confirmed only by the backend after Stripe's signed webhook verifies
  them; pending, failed, cancelled, expired and refunded transactions are clearly distinguished and
  never counted as revenue. AI replies come only from the real backend/Gemini call or the backend's
  deterministic emergency safety net — there are no mock answers, hardcoded fallbacks or fabricated
  metrics.

---

## Tech stack

- **Next.js 16** (App Router, Cache Components, React Compiler, Turbopack)
- **React 19** + **TypeScript**
- **Tailwind CSS v4** with custom design tokens (`src/app/globals.css`)
- **Better Auth** client for sessions
- **Zod** shared validation
- **Lucide** icons
- **Stripe-hosted Checkout in BDT** (redirect flow — Stripe SDK and secrets live only in the
  Express API; consultation fees are charged in BDT at 1:1, e.g. ৳1,200 → `120000` bdt minor units,
  with Adaptive Pricing disabled)
- **Google Gemini via the Express API** (`@google/genai` Interactions API — the SDK and
  `GEMINI_API_KEY` live only in the backend; this frontend calls `/api/assistant/*` with the
  Better Auth session)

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
browser. Never put server secrets in `NEXT_PUBLIC_*` variables. Stripe keys are configured in the
API repository's `.env` (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`); the frontend only needs the
API origin because it redirects to the Stripe Checkout URL returned by `POST /api/payments/checkout`.
The same applies to the AI Health Assistant: `GEMINI_API_KEY`, `GEMINI_MODEL` and related settings
belong only in the API's `.env`. This frontend never imports `@google/genai` and never receives the
Gemini key — it calls the authenticated `/api/assistant/*` endpoints on the API origin.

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
| Patient | `/dashboard/patient`, `/dashboard/patient/appointments`, `/dashboard/patient/appointments/[id]`, `/dashboard/patient/payments`, `/dashboard/patient/payments/[id]` (receipt), `/dashboard/patient/records`, `/dashboard/patient/saved` |
| Payments | `/checkout?appointmentId=…`, `/payment/success`, `/payment/fail`, `/payment/cancel` |
| Operator (doctor) | `/dashboard/operator`, `/dashboard/operator/queue`, `/dashboard/operator/schedule`, `/dashboard/operator/profile`, `/dashboard/operator/analytics` |
| Admin | `/dashboard/admin`, `/dashboard/admin/verifications`, `/dashboard/admin/clinics`, `/dashboard/admin/users`, `/dashboard/admin/departments`, `/dashboard/admin/appointments`, `/dashboard/admin/payments`, `/dashboard/admin/analytics`, `/dashboard/admin/messages`, `/dashboard/admin/audit` |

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

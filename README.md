# Cadence — Architectural Scheduling & Calendar Booking

**Cadence** is a modern, multi-user scheduling and calendar booking web application inspired by Calendly, built with **React**, **TypeScript**, **Vite**, and **Capacitor** (Android-ready).

Designed around a **Swiss Editorial & Architectural Utility** aesthetic—warm alabaster surfaces (`#F9F8F6`), crisp `1px` hairline grid lines (`#E2E0D8`), International Klein Blue (`#002FA7`) accents, and paired typography (*Newsreader* serif + *Plus Jakarta Sans* + *JetBrains Mono* tabular numerals)—Cadence works seamlessly across desktop, tablet, and mobile viewports.

---

## Key Features

- **Multi-User Authentication (`/login`)** — Sign in, register new host accounts, or use 1-click Quick Sign-In for pre-seeded team members.
- **Public Booking Flow (`/:username` & `/:username/:slug`)** — Switch between hosts, pick an event format, select a date & time in any timezone (`EST`, `PST`, `UTC`, `GMT`, `CET`, `IST`, `JST`), toggle `12h / 24h`, add multiple guest emails, and export an **`.ics` calendar invite**.
- **Smart Free-Time Finder (`/appoint`)** — Scans the next 14 days against each user's working hours, buffers, and existing bookings to show live `"Next free"` windows and enable one-click direct appointment booking.
- **Host Admin Dashboard (`/dashboard`)** — Create/edit event types (durations, buffers, minimum notice, accent tags), configure weekly working hours with split shifts and `"Copy times to all"`, and manage `Upcoming`, `Pending`, and `Past` appointments.
- **Persistent State (`localStorage`)** — All newly created users, event types, availability edits, and booked/cancelled/rescheduled meetings persist across reloads.

---

## Visual Walkthrough

### 1. Public Booking & Host Selector (`/:username`)
Visitors can switch between any registered host via the **Book Appointment With** strip and browse their active session formats with duration badges and conferencing tags.

![Public Booking Host Page](docs/screenshots/01-public-booking.png)

---

### 2. Split-Pane Date & Time Picker (`/:username/:slug`)
Desktop displays an architectural 3-pane layout (host & timezone selector, monthly calendar grid, and slide-in time slot list with `12h / 24h` toggle and split `[ Time | Next ]` confirmation). On mobile (`<768px`), it transitions into a progressive step-by-step flow with a sticky breadcrumb bar.

![Split-Pane Date and Time Picker](docs/screenshots/02-split-pane-picker.png)

---

### 3. Smart Free-Time Finder (`/appoint`)
Need to book someone whenever they are next available? `/appoint` scans the next 14 days for every user, displays live `"Next free"` summaries, and lets you appoint any open slot in one click.

![Smart Free-Time Finder](docs/screenshots/03-find-free-time.png)

---

### 4. Host Admin Dashboard (`/dashboard`)
Signed-in hosts manage their own **Event Types** (active toggle, copy booking link, slide-over editor), **Weekly Working Hours** (split shifts + `Copy times to all`), and **Scheduled Events** (`Upcoming`, `Pending`, `Past` with `Approve`, `Reschedule`, and `Cancel`).

![Host Admin Dashboard](docs/screenshots/04-host-dashboard.png)

---

### 5. Multi-User Sign In & Account Creation (`/login`)
Sign in with email/username and password, jump into any pre-seeded team account in one click, or register a new host account (automatically provisions default Mon–Fri availability and a starter event type).

![Sign In and Create Account](docs/screenshots/05-login-signin.png)

---

## Usage Guide

### Demo Accounts (Password: `demo`)
| Host | Handle | Email | Role | Base Timezone |
| :--- | :--- | :--- | :--- | :--- |
| **Elena Vance** | `@elenavance` | `elena@cadence.app` | Principal Systems Architect | `America/New_York` |
| **Marcus Chen** | `@marcuschen` | `marcus@cadence.app` | Staff Product Designer | `America/Los_Angeles` |
| **Priya Nair** | `@priyanair` | `priya@cadence.app` | VP of Engineering | `Asia/Kolkata` |

### Typical Workflows
1. **Book a Scheduled Event:** Open `/` (or `/:username`), pick a host and event card, choose your timezone, select a date & time slot, enter invitee details (optionally add guest emails), and download the `.ics` invite.
2. **Appoint Someone When Free:** Click **Find Free Time** (`/appoint`), pick a team member, set duration & timezone, and click any open slot to appoint them immediately.
3. **Host Management:** Click **Dashboard** (`/dashboard`) to create new event types, add split-shift working hours, or approve/reschedule/cancel bookings.

---

## Tech Stack & Architecture

- **Frontend:** React 19, TypeScript (`tsc -b`), Vite 8, `lucide-react`
- **Styling:** Modular CSS with CSS Custom Properties (`src/index.css`, `src/components/BookingFlowPage.css`)
- **Timezone & `.ics` Engine:** Native `Intl.DateTimeFormat` API + RFC 5545 `.ics` file generator (`src/utils/time.ts`)
- **State & Persistence:** Custom React hook store (`src/store/useAppStore.ts`) persisted in `localStorage`
- **Mobile Packaging:** Capacitor (`capacitor.config.ts`, `android/`)

```text
src/
├── types.ts                        # Data models (HostProfile, EventType, Booking, WeeklyAvailability)
├── index.css                       # Swiss Editorial design tokens & global styles
├── App.tsx                         # History API client-side router & top navigation bar
├── data/seed.ts                    # Pre-seeded hosts, events, split-shift availability, bookings
├── store/useAppStore.ts            # Multi-user state & localStorage persistence
├── utils/time.ts                   # DST-aware timezone math, slot conflict engine, .ics export
└── components/
    ├── LoginPage.tsx               # Sign In, Create Account, Quick Sign-In
    ├── PublicHostPage.tsx          # Host selector strip & event type cards
    ├── BookingFlowPage.tsx         # Split-pane calendar, time slots, invitee form, confirmation
    ├── QuickAppointPage.tsx        # /appoint 14-day free-schedule finder
    ├── DashboardPage.tsx           # Event Types, Availability builder, Scheduled Events
    ├── EventEditorModal.tsx        # Slide-over drawer for creating/editing event types
    ├── LocationBadge.tsx           # Location / conferencing badge
    └── Toast.tsx                   # Minimal notification toast
```

---

## Getting Started

### Run Locally
```bash
git clone https://github.com/adithya-prakash/cadence-booking.git
cd cadence-booking
npm install
npm run dev
```
Open **http://localhost:5173/** in your browser.

### Build for Production
```bash
npm run build
npm run preview
```

### Build Android APK (Capacitor)
Requires Android Studio / Android SDK (`ANDROID_HOME` configured):
```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```
The debug APK is output to `android/app/build/outputs/apk/debug/app-debug.apk`.

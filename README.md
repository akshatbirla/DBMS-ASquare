# Festora — Campus Event Portal (Hi.Events-Inspired)

A full-stack, PostgreSQL-backed **Campus Event Portal** with multi-tier ticketing, add-ons, promo codes, registration questions, waitlist, gate check-in, and SQL insights — built with **React 18, Vite 5, Tailwind CSS 3.4, Node.js, Express, and native `pg` SQL**.

> **Important:** Festora uses its own **SECOND, SEPARATE** Supabase / PostgreSQL project (`festora-db-2` / `festora_db`). Do not mix its database or `.env` files with any other project.

---

## Key Features

- **Shows:** Single & multi-date shows (`show_dates`), 1-click duplicate (+7 days), saved physical & online venues, lineup & schedule blocks, organizer public page (`/organizer/:slug`).
- **Ticketing & Checkout:** Free, paid, donation (min/max), tiered (Early Bird / Regular / VIP), and promo-unlocked hidden ticket types; add-ons; promo codes (`percent` / `flat`); custom registration questions; atomic PostgreSQL checkout transaction; automatic waitlist on sold-out shows.
- **Orders, Refunds & Gate Check-in:** Offline payment marking, partial/full refunds, manual attendee registration, scanner-style `pass_code` check-in with duplicate prevention, live IN/OUT counts, CSV exports.

---

## Tech Stack

- **Frontend:** React 18, Vite 5, JavaScript, Tailwind CSS 3.4, React Router DOM 6, Lucide React, Recharts, Sonner, Axios
- **Backend:** Node.js 20+, Express 4.19, JavaScript, `pg` 8.12 (native parameterized SQL), `bcryptjs`, `jsonwebtoken`, `express-validator`, `cors`, `dotenv`, `morgan`
- **Database:** PostgreSQL 15+ (22 tables, 7 views, 5 functions, 6 triggers, 18 indexes)

---

## Local Setup Instructions

### 1. Start the Local PostgreSQL Database (Docker)
Run this from the project root — it automatically creates `festora_db` and executes `schema.sql`, `alter_examples.sql`, `views.sql`, `functions.sql`, `triggers.sql`, and `seeds.sql` in order:
```bash
docker compose up -d
```

*(Or if using an existing local PostgreSQL instance, run the 6 SQL files in `database/` in order: `schema.sql` → `alter_examples.sql` → `views.sql` → `functions.sql` → `triggers.sql` → `seeds.sql`.)*

### 2. Configure Environment Variables
- Copy `server/.env.example` to `server/.env` (pre-configured for `postgresql://festora:festora_local_pass@localhost:5433/festora_db`).
- Copy `client/.env.example` to `client/.env` (`VITE_API_URL=http://localhost:5001/api`).

### 3. Install & Run
```bash
# Terminal 1 — Backend (port 5001)
cd server
npm install
npm run dev

# Terminal 2 — Frontend (port 5174)
cd client
npm install
npm run dev
```
Open **http://localhost:5174** in your browser.

---

## Demo Accounts (`festora.local`)

All seeded accounts use the demo password: **`Festora@2026`**

| Role (DB) | Display Name | Email | Password |
|---|---|---|---|
| `admin` (Control Room) | Dev Mehta | `admin@festora.local` | `Festora@2026` |
| `crew` (Crew Lead) | Ananya Rao | `crew1@festora.local` | `Festora@2026` |
| `crew` (Crew Lead) | Arjun Kapoor | `crew2@festora.local` | `Festora@2026` |
| `guest` (Guest) | Kabir Singh | `guest1@festora.local` | `Festora@2026` |
| `guest` (Guest) | Meera Nair | `guest2@festora.local` | `Festora@2026` |

---

## Documentation

- [`DATABASE.md`](DATABASE.md) — **Main DBMS Viva Document** (22 tables, all keys, ER diagram, normalization, DDL/ALTER, DML, 6 joins, subqueries, views, functions, triggers, ACID transactions, 30 sample queries, concept checklist).
- [`FESTORA_MASTER.md`](FESTORA_MASTER.md) — Application master document & 20 viva Q&As.
- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) & [`docs/FLOWBOOK.md`](docs/FLOWBOOK.md)
- [`postman/Festora.postman_collection.json`](postman/Festora.postman_collection.json)

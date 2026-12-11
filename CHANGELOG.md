# Changelog — Festora Campus Event Portal

## [1.0.0] – 2026-12-11

### Added
- Complete `festora-event-portal` full-stack JavaScript application (React 18 + Vite 5 + Tailwind CSS 3.4 frontend, Node.js + Express 4.19 + `pg` 8.12 backend).
- Dark-only Midnight Poster UI (`#0B0B14` + Amber `#FFB020`), `TopBar` + 64px `IconRail` on desktop, 4-tab `BottomTabBar` on mobile, `BottomSheet`, `SlideOver`, and `ConfirmSheet` (zero browser `alert()`/`confirm()`, zero centre modals).
- Custom JWT (12h) + bcryptjs (10 rounds) authentication across 3 roles: Control Room (`admin`), Crew Lead (`crew`), and Guest (`guest`).
- 3-step `ShowWizard` for creating and editing shows, full lifecycle transitions (`idea → live → booking_open → booking_closed → happening → wrapped`, plus `called_off`), and Crew Lead assignment via `show_crew`.
- Atomic PostgreSQL booking transaction (`BEGIN ... SELECT ... FOR UPDATE ... COMMIT`) with capacity check via `get_free_seats()`, duplicate prevention, cutoff validation, and `FST-XXXXXX` pass code generation.
- Gate check-in upsert (`ON CONFLICT (booking_id) DO UPDATE`) syncing `checkins` and `bookings.booking_state`.
- SQL Insights dashboard with Recharts charts and real `.csv` downloads (`/api/insights/export/shows.csv`, `/api/insights/export/bookings.csv`).
- Postman collection (`postman/Festora.postman_collection.json`).

### Database Changes (`festora_db` on `festora-db-2`)
- Created `database/schema.sql` with 9 tables (`members`, `tags`, `shows`, `show_crew`, `bookings`, `checkins`, `alerts`, `activity_log`, `reset_tokens`), PK/FK/CHECK/UNIQUE constraints, and B-tree indexes.
- Created `database/views.sql` (`show_booking_summary`, `guest_show_details`, `show_checkin_summary`, `monthly_booking_stats`).
- Created `database/functions.sql` (`get_free_seats`, `get_show_booking_stats`, `get_guests_for_show`).
- Created `database/triggers.sql` (`trg_members_updated_at`, `trg_shows_updated_at`, `trg_log_show_changes`, `trg_log_booking_changes`, `trg_alert_on_booking`).
- Created `database/seeds.sql` (13 members, 8 tags, 8 shows, 4 crew assignments, 25 bookings, 4 check-ins) and `database/sample_queries.sql` (20 viva-ready queries).

### Documentation
- Completed `FESTORA_MASTER.md` (all 21 sections), `README.md`, `docs/DBMS_CONCEPTS_GUIDE.md`, `docs/ER_DIAGRAM.md`, `docs/DATABASE_DESIGN.md`, `docs/API_DOCUMENTATION.md`, and `docs/FLOWBOOK.md`.

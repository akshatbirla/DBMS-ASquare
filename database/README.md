# Festora Database Setup (`festora_db` on `festora-db-2`)

> **IMPORTANT:** Run these SQL files **only** on your **SECOND, SEPARATE** Supabase / PostgreSQL project (`festora-db-2` / `festora_db`).

## Execution Order

Run the files in this exact order (via Supabase SQL Editor or `psql`):

1. `schema.sql` — Creates all 22 tables, primary/foreign/unique/check constraints, and B-tree indexes.
2. `alter_examples.sql` — Applies `ALTER TABLE` migrations (`fk_ticket_unlock_promo`, `is_featured`, `phone` length widen, `chk_pass_code_length`).
3. `views.sql` — Creates all 7 reporting views.
4. `functions.sql` — Creates all 5 stored functions (`get_free_seats`, `get_show_booking_stats`, `get_guests_for_show`, `get_ticket_remaining`, `validate_promo`).
5. `triggers.sql` — Creates all 6 triggers (`trg_*_updated_at`, `trg_log_show_changes`, `trg_log_booking_changes`, `trg_alert_on_booking`, `trg_increment_promo_usage`, `trg_alert_on_waitlist_offer`).
6. `seeds.sql` — Inserts 12 members, 1 organizer, 4 venues, 6 tags, 10 shows, 11 show_dates, 14 ticket_types, 6 addons, 4 promo_codes, 6 registration_questions, orders, 25 bookings, checkins, waitlist entries, and 1 refund.
7. *(Optional for viva)* `sample_queries.sql` — 30 commented SQL queries covering every DBMS concept.

```bash
psql "$DATABASE_URL" -f database/schema.sql
psql "$DATABASE_URL" -f database/alter_examples.sql
psql "$DATABASE_URL" -f database/views.sql
psql "$DATABASE_URL" -f database/functions.sql
psql "$DATABASE_URL" -f database/triggers.sql
psql "$DATABASE_URL" -f database/seeds.sql
```

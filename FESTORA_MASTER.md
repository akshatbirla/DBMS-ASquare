# FESTORA_MASTER.md — Application Single Source of Truth

> For the complete Database Architecture, ER Diagram, Keys, Normalization, and SQL Reference, see [`DATABASE.md`](DATABASE.md).

---

## 1. Project Overview & Reference Note
**Festora** is an original college DBMS academic project (Campus Event Portal) inspired by the feature set and event-page UX of **Hi.Events** (https://github.com/HiEventsDev/Hi.Events). No Hi.Events code, Laravel/PHP backend, branding, or assets were copied — Festora is built from scratch in **React 18 + Vite 5 + Node.js + Express + PostgreSQL (`pg`)**.

- **Brand Config:** Single-source `BRAND_NAME = "Festora"` in `client/src/config/brand.js` and `server/src/config/brand.js`.

---

## 2. Tech Stack & Roles
- **Frontend:** React 18, Vite 5, Tailwind CSS 3.4, React Router DOM 6, Lucide React, Recharts, Sonner, Axios.
- **Backend:** Node.js 20, Express 4.19, `pg` 8.12 (native parameterized SQL), `bcryptjs` (10 rounds), `jsonwebtoken` (12h), `express-validator`.
- **Database:** PostgreSQL 15+ (`festora_db` on `festora-db-2`), 22 tables, 7 views, 5 functions, 6 triggers, 18 indexes.
- **Roles:** `admin` (**Control Room**), `crew` (**Crew Lead**), `guest` (**Guest**). Public `/join` always forces `guest`.

---

## 3. Complete Routing Table

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Landing hero, search, live stats, featured poster strip, tags |
| `/explore` | Public | Poster wall with search, tag chips, date, status, sort, pagination |
| `/show/:id` | Public | Hi.Events-style event page: poster hero, lineup, schedule, venue, organizer, sticky ticket & promo panel |
| `/checkout/:showId` | `guest` | Order summary, registration questions, marketing opt-in, atomic checkout |
| `/organizer/:slug` | Public | Public organizer profile & live shows |
| `/signin`, `/join`, `/forgot`, `/reset` | Signed-out | Auth flows + demo password reset token |
| `/denied`, `*` | Anyone | Role mismatch / 404 fallback |
| `/my/home`, `/my/passes`, `/my/orders`, `/my/alerts`, `/my/account` | `guest` | Guest dashboard, pass wallet, order history, inbox, profile |
| `/control/overview` | `admin` | Bento dashboard with revenue, bookings, chart, recent orders |
| `/control/shows`, `/control/shows/new`, `/control/shows/:id`, `/control/shows/:id/edit` | `admin` | Show manager (with 1-click Duplicate), 3-step wizard, detail, editor |
| `/control/venues`, `/control/tags`, `/control/tickets`, `/control/people`, `/control/orders`, `/control/bookings`, `/control/checkin`, `/control/insights`, `/control/preferences` | `admin` | Full admin suite: venues, tags, tickets & promos, members, orders & refunds, bookings & manual attendee, scanner check-in, SQL insights & CSV exports, organizer profile |
| `/crew/overview`, `/crew/shows`, `/crew/shows/:id`, `/crew/guests`, `/crew/shows/:id/guests`, `/crew/checkin`, `/crew/shows/:id/checkin`, `/crew/account` | `crew` | Assigned shows, limited edit, guest roster + manual attendee + CSV, scanner check-in |

---

## 4. Demo Accounts (`festora.local`, password: `Festora@2026`)
- **Admin:** `admin@festora.local` (Dev Mehta)
- **Crew:** `crew1@festora.local` (Ananya Rao), `crew2@festora.local` (Arjun Kapoor)
- **Guests:** `guest1@festora.local` through `guest9@festora.local`

---

## 5. Known Issues & Future Enhancements

### Known Issues (Honest Scope)
1. **No email/SMS service:** Password reset displays a `demoToken` on `/forgot`, and notifications use the in-app `alerts` table.
2. **No live payment gateway:** Paid checkouts record `pay_state = 'pending'` (`pay_method = 'offline'`); admin marks orders paid or refunds them in `/control/orders`.
3. **Poster URLs only:** Shows accept image URLs rather than binary file uploads.

### Future Enhancements (Out of Scope)
- Reserved seat maps (venue seating charts)
- Live Stripe / Razorpay payment gateway & webhooks
- Google / Microsoft SSO and 2FA
- SMS campaigns, resale marketplace, and physical box-office hardware

---

## 6. DBMS Viva Q&A (20 Questions)

1. **Why 22 tables?** Decomposes events, multi-date slots (`show_dates`), ticket tiers (`ticket_types`), add-ons (`addons`), promos (`promo_codes`), orders (`orders`, `order_items`), passes (`bookings`), check-ins (`checkins`), and refunds (`refunds`) into 3NF/BCNF.
2. **Primary vs Candidate vs Alternate Key?** PK is the chosen minimal identifier (`bookings.id`); Candidate keys include `pass_code` and `(member_id, show_id, ticket_type_id)`; Alternate keys are the candidate keys not chosen as PK.
3. **Why `SELECT ... FOR UPDATE` in `checkoutTransaction.js`?** Locks the `shows` and `ticket_types` rows inside `BEGIN ... COMMIT` so concurrent checkouts cannot oversell the last seat.
4. **How are deadlocks avoided?** `checkoutTransaction.js` always locks the `shows` row first, then locks `ticket_types` sorted deterministically by `ticket_type_id`.
5. **Why `ALTER TABLE` in `alter_examples.sql`?** Links `ticket_types.unlock_promo_id → promo_codes(id)` after both tables exist, widens `members.phone`, and adds `is_featured` and `chk_pass_code_length`.
6. **How does PostgreSQL do MySQL's `MODIFY`?** `ALTER TABLE members ALTER COLUMN phone TYPE VARCHAR(20);`.
7. **Why store `orders.total_amount` if it's derivable?** Historical price snapshot — changing `ticket_types.price` later must not alter past receipts.
8. **How does `ON DELETE RESTRICT` protect data?** Blocks deleting a `tag` or `ticket_type` that is still referenced by `shows` or `order_items`.
9. **How does `ON DELETE CASCADE` work?** Deleting a `show` cascades to `show_dates`, `ticket_types`, `addons`, and `show_crew`.
10. **What enforces 1:1 between `bookings` and `checkins`?** `UNIQUE` constraint on `checkins.booking_id`.
11. **How is duplicate check-in prevented?** `POST /api/checkin` uses `ON CONFLICT (booking_id) DO UPDATE`, and `/api/checkin/by-code` checks existing `checkin_state = 'in'`.
12. **What are the 7 views?** `show_booking_summary`, `guest_show_details`, `show_checkin_summary`, `monthly_booking_stats`, `ticket_sales_summary`, `promo_usage_summary`, `order_summary`.
13. **What does `validate_promo()` return?** `(promo_id, discount_kind, discount_value, is_valid, reason)` checking active flag, expiry, `usage_limit`, and `show_id`.
14. **How does `get_ticket_remaining()` work?** Returns `LEAST(quantity_limit - sold, get_free_seats(show_id))`.
15. **What triggers fire on checkout?** `trg_increment_promo_usage` on `orders`, `trg_alert_on_booking` and `trg_log_booking_changes` on `bookings`.
16. **What happens on full refund?** `refunds` row inserted, `orders.pay_state = 'refunded'`, `bookings.booking_state = 'cancelled'`, and oldest `waitlist_entries` row is promoted to `'offered'`.
17. **Difference between `WHERE` and `HAVING`?** `WHERE` filters rows before grouping; `HAVING` filters groups after `GROUP BY`.
18. **Why `LEFT JOIN` in `show_checkin_summary`?** Preserves shows that have 0 bookings or 0 check-ins.
19. **How is SQL injection prevented?** Every `pg` query uses parameterized placeholders (`$1, $2`).
20. **Why no ORM?** Native SQL keeps joins, constraints, functions, triggers, and transactions transparent for DBMS study and viva examination.

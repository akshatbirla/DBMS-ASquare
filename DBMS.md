# Festora — Easy-to-Read DBMS & SQL Guide (`DBMS.md`)

> **Database:** `festora_db` (PostgreSQL 15+ / Embedded PGlite 16)  
> **Written in simple, everyday English for quick learning & college DBMS practical/viva exams.**  
> **Total Objects:** **22 tables**, **7 views**, **5 functions**, **6 triggers**, **15+ indexes**.

---

## 1. SQL Basics Explained Simply

### All Types of Keys
- **Primary Key (PK):** The unique ID card of a table. Never duplicated, never `NULL`. Example: `members.id`, `shows.id`.
- **Candidate Key:** Any column (or group of columns) that uniquely identifies a row and *could* be the Primary Key. Example: in `members`, both `id` and `email` are Candidate Keys.
- **Alternate Key:** A Candidate Key that was *not* chosen as the Primary Key. Example: `members.email`, `organizers.slug`, `tags.tag_name`, `promo_codes.code`, `bookings.pass_code`.
- **Super Key:** Any set of columns that uniquely identifies a row (even if extra columns are added). Example: `{id}`, `{email}`, `{id, display_name}`.
- **Foreign Key (FK):** A column that points to the Primary Key of another table to link them together. Example: `shows.tag_id` → `tags.id`.
- **Composite Unique Key:** Two or more columns combined that must be unique together. Example: `UNIQUE (show_id, crew_id)` in `show_crew`.

### DDL vs DML vs CRUD
- **DDL (Data Definition Language):** Builds or modifies the *structure* of tables (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`).
- **DML (Data Manipulation Language):** Reads or changes the *data* inside tables (`INSERT`, `SELECT`, `UPDATE`, `DELETE`).
- **CRUD:**
  - **C**reate = `INSERT`
  - **R**ead = `SELECT`
  - **U**pdate = `UPDATE`
  - **D**elete = `DELETE`

### Sessions & ACID Transactions
- A **Session** is one active connection between the Node.js server and PostgreSQL.
- A **Transaction** wraps multiple queries into one safe all-or-nothing block: `BEGIN` → queries → `COMMIT` (save all) or `ROLLBACK` (undo all on error).
- In Festora (`server/src/domain/checkoutTransaction.js`), checkout runs inside one transaction and locks the show row using `SELECT ... FOR UPDATE` so two people can never buy the same last seat!

---

## 2. All 22 Tables Grouped by Module (Complete List)

### Module 1: Members, Auth & Organizers

#### 1. `members`
- **Stores:** All users — Control Room (`admin`), Crew Lead (`crew`), and Guest (`guest`).
- **Primary Key:** `id` | **Candidate Keys:** `id`, `email` | **Alternate Key:** `email` | **Super Keys:** `{id}`, `{email}`, `{id, email}`, `{id, display_name}`
- **Foreign Keys:** None.
- **CRUD + ALTER:**
  ```sql
  INSERT INTO members (display_name, email, pass_hash, role, stream, study_year) VALUES ('Asha Verma', 'asha@festora.local', '<hash>', 'guest', 'CSE', 2);
  SELECT id, display_name, role FROM members WHERE role = 'crew';
  UPDATE members SET study_year = 3 WHERE email = 'asha@festora.local';
  DELETE FROM members WHERE id = $1;
  ALTER TABLE members ADD COLUMN IF NOT EXISTS instagram_handle VARCHAR(60);
  ```

#### 2. `organizers`
- **Stores:** Public organizer crew profiles linked to a member owner.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `slug` | **Alternate Key:** `slug` | **Super Keys:** `{id}`, `{slug}`, `{id, org_name}`
- **Foreign Keys:** `owner_id` → `members(id)` (`ON DELETE CASCADE`).

#### 3. `reset_tokens`
- **Stores:** SHA-256 hashed single-use password reset tokens with expiry.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `member_id` → `members(id)` (`ON DELETE CASCADE`).

---

### Module 2: Venues, Tags & Shows

#### 4. `venues`
- **Stores:** Physical campus venues and online meeting links.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `created_by` → `members(id)` (`ON DELETE SET NULL`).

#### 5. `tags`
- **Stores:** Show categories separated into their own table for **3NF** normalization (e.g., Concert, Hackathon, Workshop).
- **Primary Key:** `id` | **Candidate Keys:** `id`, `tag_name` | **Alternate Key:** `tag_name` | **Foreign Keys:** None.

#### 6. `shows`
- **Stores:** Core events/shows with capacity (`seat_limit`), cutoff deadline, lineup, schedule, and lifecycle status (`idea` → `live` → `booking_open` → `booking_closed` → `happening` → `wrapped` / `called_off`).
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Super Keys:** `{id}`, `{id, headline}`
- **Foreign Keys:** `tag_id` → `tags(id)` (`RESTRICT`), `organizer_id` → `organizers(id)` (`SET NULL`), `venue_id` → `venues(id)` (`SET NULL`), `made_by` → `members(id)` (`RESTRICT`).

#### 7. `show_dates`
- **Stores:** Single or multiple date/time slots per show (recurring/multi-day festivals).
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(show_id, show_day, gates_open)` | **Alternate Key:** `(show_id, show_day, gates_open)`
- **Foreign Keys:** `show_id` → `shows(id)` (`CASCADE`).

#### 8. `show_crew`
- **Stores:** Many-to-Many assignment linking Crew Leads (`members`) to `shows`.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(show_id, crew_id)` | **Alternate Key:** `(show_id, crew_id)`
- **Foreign Keys:** `show_id` → `shows(id)` (`CASCADE`), `crew_id` → `members(id)` (`CASCADE`), `picked_by` → `members(id)` (`SET NULL`).

---

### Module 3: Ticketing, Add-ons, Promos & Questions

#### 9. `ticket_types`
- **Stores:** Free, paid, donation, tiered, and promo-unlocked hidden ticket types per show.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(show_id, ticket_name)` | **Alternate Key:** `(show_id, ticket_name)`
- **Foreign Keys:** `show_id` → `shows(id)` (`CASCADE`), `unlock_promo_id` → `promo_codes(id)` (added via `ALTER TABLE` in `database/alter_examples.sql`!).

#### 10. `addons`
- **Stores:** Merch, food coupons, and optional extras per show with `stock_limit`.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(show_id, addon_name)` | **Foreign Keys:** `show_id` → `shows(id)` (`CASCADE`).

#### 11. `promo_codes`
- **Stores:** Percentage or flat discount codes with usage limit and expiry date.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `code` | **Alternate Key:** `code` | **Foreign Keys:** `show_id` → `shows(id)` (`CASCADE`).

#### 12. `registration_questions`
- **Stores:** Custom checkout questions (`text`, `single_choice`, `yes_no`) per show.
- **Primary Key:** `id` | **Candidate Keys:** `id` | **Foreign Keys:** `show_id` → `shows(id)` (`CASCADE`).

---

### Module 4: Orders, Bookings, Add-ons & Answers

#### 13. `orders`
- **Stores:** Financial checkout snapshot (subtotal, discount, tax, total, `pay_state`, `pay_method`).
- **Primary Key:** `id` | **Candidate Keys:** `id`
- **Foreign Keys:** `member_id` → `members(id)` (`CASCADE`), `show_id` → `shows(id)` (`CASCADE`), `promo_id` → `promo_codes(id)` (`SET NULL`).

#### 14. `order_items`
- **Stores:** Individual ticket line items inside an order.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(order_id, ticket_type_id)`
- **Foreign Keys:** `order_id` → `orders(id)` (`CASCADE`), `ticket_type_id` → `ticket_types(id)` (`RESTRICT`).

#### 15. `bookings`
- **Stores:** Individual attendee passes with unique `pass_code` and `booking_state`.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `pass_code`, `(member_id, show_id, ticket_type_id)` | **Alternate Keys:** `pass_code`, `(member_id, show_id, ticket_type_id)`
- **Foreign Keys:** `member_id` (`CASCADE`), `show_id` (`CASCADE`), `show_date_id` (`SET NULL`), `order_id` (`SET NULL`), `ticket_type_id` (`SET NULL`).

#### 16. `booking_addons`
- **Stores:** M:N bridge linking `bookings` to `addons` bought with them.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(booking_id, addon_id)`
- **Foreign Keys:** `booking_id` (`CASCADE`), `addon_id` (`RESTRICT`).

#### 17. `registration_answers`
- **Stores:** Answers submitted during checkout for custom questions.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(booking_id, question_id)`
- **Foreign Keys:** `booking_id` (`CASCADE`), `question_id` (`CASCADE`).

---

### Module 5: Waitlist, Gate Check-in & Refunds

#### 18. `waitlist_entries`
- **Stores:** FIFO queue for sold-out shows (`waiting` → `offered` → `converted` / `left`).
- **Primary Key:** `id` | **Candidate Keys:** `id`, `(member_id, show_id)`
- **Foreign Keys:** `member_id` (`CASCADE`), `show_id` (`CASCADE`), `ticket_type_id` (`SET NULL`).

#### 19. `checkins`
- **Stores:** 1:1 gate attendance state (`in` / `out`) per booking.
- **Primary Key:** `id` | **Candidate Keys:** `id`, `booking_id` | **Alternate Key:** `booking_id`
- **Foreign Keys:** `booking_id` (`CASCADE`), `checked_by` (`SET NULL`).

#### 20. `refunds`
- **Stores:** Full or partial refund audit records per order.
- **Primary Key:** `id` | **Candidate Keys:** `id`
- **Foreign Keys:** `order_id` (`CASCADE`), `processed_by` (`SET NULL`).

---

### Module 6: Alerts & Audit Log

#### 21. `alerts`
- **Stores:** In-app notification inbox per member (`seen` boolean).
- **Primary Key:** `id` | **Candidate Keys:** `id`
- **Foreign Keys:** `member_id` (`CASCADE`).

#### 22. `activity_log`
- **Stores:** Trigger-populated audit log tracking every show/booking change.
- **Primary Key:** `id` | **Candidate Keys:** `id`
- **Foreign Keys:** `member_id` (`SET NULL`).

---

## 3. SQL Joins Used in Festora (Easy Examples)

- **INNER JOIN:** Keeps only matching rows in both tables (e.g., `guest_show_details` joins `bookings` with `members` and `shows`).
- **LEFT JOIN:** Keeps *all* rows from the left table even with 0 matches on the right (e.g., `show_checkin_summary` keeps shows with 0 check-ins).
- **RIGHT JOIN:** Opposite of LEFT JOIN.
- **FULL OUTER JOIN:** Keeps all rows from both tables.
- **SELF JOIN:** Joins a table to itself (e.g., finding two shows sharing the same `tag_id`).

---

## 4. `ALTER TABLE` Examples (from `database/alter_examples.sql`)

`database/alter_examples.sql` actually runs as Step 2 of DB initialization and adds the foreign key constraint linking `ticket_types.unlock_promo_id` → `promo_codes(id)` — proving `ALTER TABLE` in real execution!

---

## 5. Views, Functions & Triggers Summary

- **7 Views (`database/views.sql`):** `show_booking_summary`, `guest_show_details`, `show_checkin_summary`, `monthly_booking_stats`, `ticket_sales_summary`, `promo_usage_summary`, `order_summary`.
- **5 Functions (`database/functions.sql`):** `get_free_seats`, `get_show_booking_stats`, `get_guests_for_show`, `get_ticket_remaining`, `validate_promo`.
- **6 Triggers (`database/triggers.sql`):** `refresh_updated_at`, `log_show_changes`, `log_booking_changes`, `alert_on_booking`, `increment_promo_usage`, `alert_on_waitlist_offer`.

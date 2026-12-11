# DATABASE.md — Festora PostgreSQL Architecture & DBMS Viva Reference

> **Single Source of Truth for the Database Layer (`festora_db` on `festora-db-2`).**  
> Every table, key, constraint, view, function, trigger, index, and query below matches [`database/schema.sql`](database/schema.sql), [`database/alter_examples.sql`](database/alter_examples.sql), [`database/views.sql`](database/views.sql), [`database/functions.sql`](database/functions.sql), [`database/triggers.sql`](database/triggers.sql), and [`database/sample_queries.sql`](database/sample_queries.sql) directly.

---

## 13.1 Overview

- **DBMS Engine:** PostgreSQL 15+ (hosted on a dedicated, separate Supabase project `festora-db-2`, database `festora_db`).
- **Why PostgreSQL:** Native ACID transactions with row-level locking (`SELECT ... FOR UPDATE`), rich `CHECK` constraints, PL/pgSQL stored functions, triggers, partial/conditional aggregates (`FILTER`), and strict referential integrity without hiding SQL behind an ORM.
- **Schema Totals:**
  - **22 Tables** (`members`, `organizers`, `venues`, `tags`, `shows`, `show_dates`, `show_crew`, `ticket_types`, `addons`, `promo_codes`, `registration_questions`, `orders`, `order_items`, `bookings`, `booking_addons`, `registration_answers`, `waitlist_entries`, `checkins`, `refunds`, `alerts`, `activity_log`, `reset_tokens`)
  - **7 Views** (`show_booking_summary`, `guest_show_details`, `show_checkin_summary`, `monthly_booking_stats`, `ticket_sales_summary`, `promo_usage_summary`, `order_summary`)
  - **5 Stored Functions** (`get_free_seats`, `get_show_booking_stats`, `get_guests_for_show`, `get_ticket_remaining`, `validate_promo`)
  - **6 Trigger Definitions** (`trg_members_updated_at`, `trg_shows_updated_at`, `trg_orders_updated_at`, `trg_log_show_changes`, `trg_log_booking_changes`, `trg_alert_on_booking`, `trg_increment_promo_usage`, `trg_alert_on_waitlist_offer` — 6 trigger functions/events)
  - **18 Explicit Indexes** (including unique & composite indexes)
- **Backend Connection:** One shared `pg.Pool` in [`server/src/config/pool.js`](server/src/config/pool.js) reading `process.env.DATABASE_URL`, with parameterized queries (`$1, $2, ...`) everywhere.
- **SQL Run Order:**
  1. `database/schema.sql`
  2. `database/alter_examples.sql`
  3. `database/views.sql`
  4. `database/functions.sql`
  5. `database/triggers.sql`
  6. `database/seeds.sql`

---

## 13.2 ER Diagram — Code + Explanation

```mermaid
erDiagram
    MEMBERS ||--o{ ORGANIZERS : "owns (owner_id)"
    MEMBERS ||--o{ VENUES : "creates (created_by)"
    MEMBERS ||--o{ SHOWS : "creates (made_by)"
    ORGANIZERS ||--o{ SHOWS : "presents (organizer_id)"
    VENUES ||--o{ SHOWS : "hosts (venue_id)"
    TAGS ||--o{ SHOWS : "categorizes (tag_id)"
    SHOWS ||--o{ SHOW_DATES : "scheduled on"
    SHOWS ||--o{ SHOW_CREW : "staffed via"
    MEMBERS ||--o{ SHOW_CREW : "assigned crew (crew_id)"
    SHOWS ||--o{ TICKET_TYPES : "offers"
    PROMO_CODES ||--o{ TICKET_TYPES : "unlocks (unlock_promo_id)"
    SHOWS ||--o{ ADDONS : "sells"
    SHOWS ||--o{ PROMO_CODES : "scoped to"
    SHOWS ||--o{ REGISTRATION_QUESTIONS : "asks"
    MEMBERS ||--o{ ORDERS : "places"
    SHOWS ||--o{ ORDERS : "for show"
    PROMO_CODES ||--o{ ORDERS : "discounts"
    ORDERS ||--o{ ORDER_ITEMS : "contains"
    TICKET_TYPES ||--o{ ORDER_ITEMS : "purchased as"
    MEMBERS ||--o{ BOOKINGS : "holds pass"
    SHOWS ||--o{ BOOKINGS : "for show"
    SHOW_DATES ||--o{ BOOKINGS : "for date"
    ORDERS ||--o{ BOOKINGS : "paid via"
    TICKET_TYPES ||--o{ BOOKINGS : "tier"
    BOOKINGS ||--o{ BOOKING_ADDONS : "includes"
    ADDONS ||--o{ BOOKING_ADDONS : "chosen in"
    BOOKINGS ||--o{ REGISTRATION_ANSWERS : "answers"
    REGISTRATION_QUESTIONS ||--o{ REGISTRATION_ANSWERS : "answered by"
    MEMBERS ||--o{ WAITLIST_ENTRIES : "queues"
    SHOWS ||--o{ WAITLIST_ENTRIES : "waitlists"
    TICKET_TYPES ||--o{ WAITLIST_ENTRIES : "prefers"
    BOOKINGS ||--|| CHECKINS : "verified 1:1"
    MEMBERS ||--o{ CHECKINS : "checked by"
    ORDERS ||--o{ REFUNDS : "refunded via"
    MEMBERS ||--o{ REFUNDS : "processed by"
    MEMBERS ||--o{ ALERTS : "receives"
    MEMBERS ||--o{ ACTIVITY_LOG : "actor"
    MEMBERS ||--o{ RESET_TOKENS : "requests"

    MEMBERS { uuid id PK }
    ORGANIZERS { uuid id PK }
    VENUES { uuid id PK }
    TAGS { uuid id PK }
    SHOWS { uuid id PK }
    SHOW_DATES { uuid id PK }
    SHOW_CREW { uuid id PK }
    TICKET_TYPES { uuid id PK }
    ADDONS { uuid id PK }
    PROMO_CODES { uuid id PK }
    REGISTRATION_QUESTIONS { uuid id PK }
    ORDERS { uuid id PK }
    ORDER_ITEMS { uuid id PK }
    BOOKINGS { uuid id PK }
    BOOKING_ADDONS { uuid id PK }
    REGISTRATION_ANSWERS { uuid id PK }
    WAITLIST_ENTRIES { uuid id PK }
    CHECKINS { uuid id PK }
    REFUNDS { uuid id PK }
    ALERTS { uuid id PK }
    ACTIVITY_LOG { uuid id PK }
    RESET_TOKENS { uuid id PK }
```

### Relationships Summary

| From Table | To Table | Type | Foreign Key | ON DELETE / ON UPDATE | Real-Life Meaning |
|---|---|---|---|---|---|
| `organizers` | `members` | N:1 | `owner_id` | `CASCADE` | An organizer profile belongs to a member. |
| `shows` | `tags` | N:1 | `tag_id` | `RESTRICT` / `CASCADE` | A category tag cannot be deleted while shows use it. |
| `shows` | `organizers` | N:1 | `organizer_id` | `SET NULL` | Show remains if organizer profile is removed. |
| `shows` | `venues` | N:1 | `venue_id` | `SET NULL` | Show retains `place` text if venue record is removed. |
| `shows` | `members` | N:1 | `made_by` | `RESTRICT` | Preserves accountability of who created the show. |
| `show_dates` | `shows` | N:1 | `show_id` | `CASCADE` | One show can have multiple date/time slots. |
| `show_crew` | `shows` & `members` | M:N | `show_id`, `crew_id` | `CASCADE` | Multiple crew leads can run multiple shows. |
| `ticket_types` | `shows` | N:1 | `show_id` | `CASCADE` | Each show defines its own ticket tiers. |
| `ticket_types` | `promo_codes` | N:1 | `unlock_promo_id` | `SET NULL` | Hidden ticket unlocked by a specific promo code. |
| `orders` | `members` & `shows` | N:1 | `member_id`, `show_id` | `CASCADE` | Checkout order placed by a guest for a show. |
| `order_items` | `orders` & `ticket_types` | M:N | `order_id`, `ticket_type_id` | `CASCADE` / `RESTRICT` | Line items per ticket tier in an order. |
| `bookings` | `members`, `shows`, `orders`, `ticket_types` | N:1 | `member_id`, `show_id`, `order_id`, `ticket_type_id` | `CASCADE` / `SET NULL` | Individual pass with unique `pass_code`. |
| `booking_addons` | `bookings` & `addons` | M:N | `booking_id`, `addon_id` | `CASCADE` / `RESTRICT` | Merch/food add-ons attached to a pass. |
| `registration_answers` | `bookings` & `registration_questions` | M:N | `booking_id`, `question_id` | `CASCADE` | Guest's answers to custom checkout questions. |
| `checkins` | `bookings` | 1:1 | `booking_id` (`UNIQUE`) | `CASCADE` | Exactly one gate check-in record per pass. |
| `refunds` | `orders` | N:1 | `order_id` | `CASCADE` | Full or partial refund history for an order. |

**Why Junction Tables Exist (`show_crew`, `order_items`, `booking_addons`, `registration_answers`):** Relational databases cannot store multi-valued arrays cleanly in 1NF. A Many-to-Many (M:N) relationship is decomposed into two 1:N relationships via a junction table with a composite `UNIQUE` constraint (e.g. `UNIQUE(show_id, crew_id)`).

---

## 13.3 Table-by-Table Dictionary (All 22 Tables)

### 1. `members`
| Column | Data Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Surrogate member identifier |
| `display_name` | `VARCHAR(100)` | `NOT NULL` | Full name shown in UI |
| `email` | `VARCHAR(150)` | `NOT NULL UNIQUE` | Login email |
| `phone` | `VARCHAR(20)` | *(widened in alter_examples.sql)* | Contact number |
| `pass_hash` | `TEXT` | `NOT NULL` | Bcrypt password hash |
| `college` | `VARCHAR(150)` | `NULL` | Campus / college name |
| `stream` | `VARCHAR(100)` | `NULL` | Academic branch |
| `study_year` | `INT` | `CHECK (study_year BETWEEN 1 AND 5)` | Year of study |
| `role` | `VARCHAR(20)` | `NOT NULL DEFAULT 'guest' CHECK (role IN ('admin','crew','guest'))` | RBAC role |
| `marketing_opt_in` | `BOOLEAN` | `DEFAULT FALSE` | Promo updates opt-in |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Soft-disable flag |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Audit timestamps |
- **Primary Key:** `id` (immutable UUID).
- **Candidate Keys:** `id`, `email`.
- **Alternate Key:** `email`.
- **Super Keys:** `{id}`, `{email}`, `{id, email}`, `{id, display_name, role}`, `{email, role}`.
- **Foreign Keys:** None.

### 2. `organizers`
| Column | Data Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` | Organizer ID |
| `owner_id` | `UUID` | `NOT NULL FK → members(id) ON DELETE CASCADE` | Owning member |
| `org_name` | `VARCHAR(150)` | `NOT NULL` | Display name |
| `slug` | `VARCHAR(80)` | `NOT NULL UNIQUE` | URL slug (`/organizer/:slug`) |
| `bio`, `logo_url` | `TEXT` | `NULL` | Profile details |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `DEFAULT NOW()` | Audit timestamps |
- **PK:** `id` | **Candidate Keys:** `id`, `slug` | **Alternate Key:** `slug` | **Super Keys:** `{id}`, `{slug}`, `{id, owner_id}` | **FK:** `owner_id → members.id`.

### 3. `venues`
| Column | Data Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Venue ID |
| `venue_name` | `VARCHAR(150)` | `NOT NULL` | Hall / ground name |
| `address`, `city` | `TEXT` / `VARCHAR(80)` | `NULL` | Physical address (required in backend if `is_online = FALSE`) |
| `capacity` | `INT` | `CHECK (capacity > 0)` | Max venue seats |
| `is_online` | `BOOLEAN` | `DEFAULT FALSE` | Virtual stage toggle |
| `meeting_link` | `TEXT` | `NULL` | Stream/meeting URL |
| `created_by` | `UUID` | `FK → members(id) ON DELETE SET NULL` | Creator |
- **PK:** `id` | **Candidate Key:** `id` | **Super Keys:** `{id}`, `{id, venue_name}` | **FK:** `created_by → members.id`.

### 4. `tags`
| Column | Data Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Tag ID |
| `tag_name` | `VARCHAR(80)` | `NOT NULL UNIQUE` | Category name |
| `tag_note` | `TEXT` | `NULL` | Short description |
| `tag_colour` | `VARCHAR(7)` | `DEFAULT '#FFB020'` | Hex badge colour |
- **PK:** `id` | **Candidate Keys:** `id`, `tag_name` | **Alternate Key:** `tag_name` | **Super Keys:** `{id}`, `{tag_name}`.

### 5. `shows`
| Column | Data Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Show ID |
| `headline` | `VARCHAR(200)` | `NOT NULL` | Event title |
| `details` | `TEXT` | `NOT NULL` | Full description |
| `tag_id` | `UUID` | `NOT NULL FK → tags(id) ON DELETE RESTRICT ON UPDATE CASCADE` | Category |
| `organizer_id` | `UUID` | `FK → organizers(id) ON DELETE SET NULL` | Organizer |
| `venue_id` | `UUID` | `FK → venues(id) ON DELETE SET NULL` | Saved venue |
| `place` | `VARCHAR(200)` | `NOT NULL` | Display location |
| `seat_limit` | `INT` | `NOT NULL CHECK (seat_limit > 0 AND seat_limit <= 5000)` | Ceiling capacity |
| `booking_cutoff` | `TIMESTAMPTZ` | `NOT NULL` | Booking deadline |
| `ticket_price` | `NUMERIC(10,2)` | `NOT NULL DEFAULT 0 CHECK (ticket_price >= 0)` | Base display price |
| `poster_url`, `lineup`, `schedule_note` | `TEXT` | `NULL` | Poster & program info |
| `show_status` | `VARCHAR(30)` | `NOT NULL DEFAULT 'idea' CHECK (...)` | Lifecycle state |
| `is_recurring` | `BOOLEAN` | `DEFAULT FALSE` | Multi-date flag |
| `is_featured` | `BOOLEAN` | `DEFAULT FALSE` *(added in alter_examples.sql)* | Featured flag |
| `made_by` | `UUID` | `NOT NULL FK → members(id) ON DELETE RESTRICT` | Creator admin |
- **PK:** `id` | **Candidate Key:** `id` | **Super Keys:** `{id}`, `{id, headline}`, `{id, show_status, tag_id}` | **FKs:** `tag_id`, `organizer_id`, `venue_id`, `made_by`.

### 6. `show_dates`
| Column | Data Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY` | Slot ID |
| `show_id` | `UUID` | `NOT NULL FK → shows(id) ON DELETE CASCADE` | Parent show |
| `show_day` | `DATE` | `NOT NULL` | Calendar date |
| `gates_open`, `gates_close` | `TIME` | `NOT NULL`, `CHECK (gates_close > gates_open)` | Door times |
| `date_capacity` | `INT` | `CHECK (date_capacity > 0)` | Optional per-date cap |
- **PK:** `id` | **Candidate Keys:** `id`, `(show_id, show_day, gates_open)` *(composite candidate key)* | **Alternate Key:** `(show_id, show_day, gates_open)` | **Super Keys:** `{id}`, `{show_id, show_day, gates_open}`, `{show_id, show_day, gates_open, gates_close}` | **FK:** `show_id → shows.id`.

### 7. `show_crew`
Columns: `id (PK)`, `show_id (FK → shows.id CASCADE)`, `crew_id (FK → members.id CASCADE)`, `picked_by (FK → members.id SET NULL)`, `picked_at`.
- **Candidate Keys:** `id`, `(show_id, crew_id)` (composite) | **Alternate Key:** `(show_id, crew_id)`.

### 8. `ticket_types`
Columns: `id (PK)`, `show_id (FK → shows.id CASCADE)`, `ticket_name`, `ticket_kind CHECK ('free','paid','donation','tiered')`, `price`, `min_donation`, `max_donation`, `quantity_limit`, `per_order_limit`, `sale_start`, `sale_end`, `is_hidden`, `unlock_promo_id (FK → promo_codes.id SET NULL via alter_examples.sql)`, `sort_order`.
- **Candidate Keys:** `id`, `(show_id, ticket_name)` | **Super Keys:** `{id}`, `{show_id, ticket_name}`, `{id, ticket_kind, price}`.

### 9. `addons`
Columns: `id (PK)`, `show_id (FK → shows.id CASCADE)`, `addon_name`, `addon_price (>=0)`, `stock_limit (>=0)`.
- **Candidate Keys:** `id`, `(show_id, addon_name)`.

### 10. `promo_codes`
Columns: `id (PK)`, `show_id (FK → shows.id CASCADE, NULL=global)`, `code (UNIQUE)`, `discount_kind ('percent','flat')`, `discount_value (>0, <=100 if percent)`, `usage_limit`, `times_used`, `expires_at`, `is_active`.
- **Candidate Keys:** `id`, `code` | **Alternate Key:** `code` | **Super Keys:** `{id}`, `{code}`, `{id, code}`.

### 11. `registration_questions`
Columns: `id (PK)`, `show_id (FK → shows.id CASCADE)`, `question_text`, `question_kind ('text','single_choice','yes_no')`, `choices`, `is_required`, `sort_order`.

### 12. `orders`
Columns: `id (PK)`, `member_id (FK → members.id CASCADE)`, `show_id (FK → shows.id CASCADE)`, `promo_id (FK → promo_codes.id SET NULL)`, `subtotal`, `discount_amount`, `tax_amount`, `total_amount`, `pay_state ('free','pending','paid','refunded','partially_refunded')`, `pay_method ('free','offline','online_demo')`, `marketing_opt_in`, `created_at`, `updated_at`.
- **PK:** `id` | **Super Keys:** `{id}`, `{id, member_id}`, `{id, member_id, total_amount}`.

### 13. `order_items`
Columns: `id (PK)`, `order_id (FK → orders.id CASCADE)`, `ticket_type_id (FK → ticket_types.id RESTRICT)`, `quantity (>0)`, `unit_price (>=0)`, `line_total (>=0)`.
- **Candidate Keys:** `id`, `(order_id, ticket_type_id)` (composite).

### 14. `bookings`
Columns: `id (PK)`, `member_id (FK → members.id CASCADE)`, `show_id (FK → shows.id CASCADE)`, `show_date_id (FK → show_dates.id SET NULL)`, `order_id (FK → orders.id SET NULL)`, `ticket_type_id (FK → ticket_types.id SET NULL)`, `booked_on`, `pass_code (UNIQUE, CHECK len >= 6)`, `booking_state ('booked','waitlisted','cancelled','checked_in','no_show')`, `pay_state ('free','pending','paid','refunded')`.
- **PK:** `id` | **Candidate Keys:** `id`, `pass_code`, `(member_id, show_id, ticket_type_id)` | **Alternate Keys:** `pass_code`, `(member_id, show_id, ticket_type_id)` | **Super Keys:** `{id}`, `{pass_code}`, `{member_id, show_id, ticket_type_id}`.

### 15. `booking_addons`
Columns: `id (PK)`, `booking_id (FK → bookings.id CASCADE)`, `addon_id (FK → addons.id RESTRICT)`, `quantity (>0)`, `unit_price (>=0)`.
- **Candidate Keys:** `id`, `(booking_id, addon_id)` (composite).

### 16. `registration_answers`
Columns: `id (PK)`, `booking_id (FK → bookings.id CASCADE)`, `question_id (FK → registration_questions.id CASCADE)`, `answer_text`.
- **Candidate Keys:** `id`, `(booking_id, question_id)` (composite).

### 17. `waitlist_entries`
Columns: `id (PK)`, `member_id (FK → members.id CASCADE)`, `show_id (FK → shows.id CASCADE)`, `ticket_type_id (FK → ticket_types.id SET NULL)`, `joined_at`, `wait_state ('waiting','offered','converted','left')`.
- **Candidate Keys:** `id`, `(member_id, show_id)`.

### 18. `checkins`
Columns: `id (PK)`, `booking_id (UNIQUE FK → bookings.id CASCADE)`, `checkin_state ('in','out')`, `checked_by (FK → members.id SET NULL)`, `checked_at`.
- **PK:** `id` | **Candidate Keys:** `id`, `booking_id` (enforces 1:1 with `bookings`).

### 19. `refunds`
Columns: `id (PK)`, `order_id (FK → orders.id CASCADE)`, `refund_amount (>0)`, `refund_kind ('full','partial')`, `reason`, `processed_by (FK → members.id SET NULL)`, `created_at`.

### 20. `alerts`
Columns: `id (PK)`, `member_id (FK → members.id CASCADE)`, `heading`, `body`, `seen (DEFAULT FALSE)`, `created_at`.

### 21. `activity_log`
Columns: `id (PK)`, `member_id (FK → members.id SET NULL)`, `deed`, `thing_type`, `thing_id`, `note`, `created_at`.

### 22. `reset_tokens`
Columns: `id (PK)`, `member_id (FK → members.id CASCADE)`, `token_hash`, `expires_at`, `spent (DEFAULT FALSE)`, `created_at`.

---

## 13.4 Keys — Complete Theory With Festora Examples

| Key Type | Definition | Festora Examples |
|---|---|---|
| **Primary Key (PK)** | Minimal non-null unique identifier chosen for a table. | `members.id`, `shows.id` |
| **Candidate Key** | Any minimal attribute(s) capable of uniquely identifying a row. | `bookings.pass_code`, `members.email` |
| **Super Key** | Any superset of a candidate key (may contain extra attributes). | `{members.id, members.role}`, `{promo_codes.code, promo_codes.is_active}` |
| **Alternate Key** | Candidate key not chosen as the Primary Key. | `members.email`, `organizers.slug` |
| **Foreign Key (FK)** | Column referencing a PK/unique key in another table to enforce referential integrity. | `shows.tag_id → tags.id`, `orders.promo_id → promo_codes.id` |
| **Composite Key** | Key formed by 2+ columns together. | `show_dates(show_id, show_day, gates_open)`, `order_items(order_id, ticket_type_id)` |
| **Surrogate vs Natural** | Surrogate = system-generated (`UUID`); Natural = business meaning. | Surrogate: `bookings.id`; Natural: `bookings.pass_code`, `promo_codes.code` |

**Why Surrogate UUID PK + Composite UNIQUE:** Using `id UUID PRIMARY KEY` keeps foreign keys single-column and immutable even if a natural key (like `email` or `show_day`) changes, while `UNIQUE(show_id, show_day, gates_open)` still enforces business uniqueness.

---

## 13.5 Constraints & Referential Integrity

- **`PRIMARY KEY`:** `id UUID PRIMARY KEY DEFAULT gen_random_uuid()` — rejects NULL or duplicate IDs (`23505`).
- **`FOREIGN KEY`:** Prevents orphan rows (`23503`).
  - `ON DELETE CASCADE`: Deleting a show removes its `show_dates`, `ticket_types`, `addons`, `show_crew`.
  - `ON DELETE RESTRICT`: Deleting a `tag` used by `shows` fails (`23503`), protecting categories.
  - `ON DELETE SET NULL`: Deleting a `venue` sets `shows.venue_id = NULL` without losing the show.
  - `ON UPDATE CASCADE`: Tag ID updates propagate to `shows.tag_id`.
- **`UNIQUE`:** `members.email`, `bookings.pass_code`, `checkins.booking_id`.
- **`NOT NULL`:** `shows.headline`, `members.pass_hash`, `orders.total_amount`.
- **`CHECK`:** `seat_limit BETWEEN 1 AND 5000`, `gates_close > gates_open`, `discount_value <= 100` when `discount_kind = 'percent'`.
- **`DEFAULT`:** `role DEFAULT 'guest'`, `created_at DEFAULT NOW()`, `is_active DEFAULT TRUE`.

---

## 13.6 Normalization (1NF, 2NF, 3NF, BCNF)

- **1NF (Atomic Values):** No repeating groups or comma-separated lists for relations. Example: `tags` is its own table rather than storing `"Concert,Music"` inside `shows`.
- **2NF (Full Functional Dependency):** Every non-key column depends on the whole candidate key. In `order_items(order_id, ticket_type_id)`, `quantity` and `line_total` depend on both `order_id` AND `ticket_type_id`.
- **3NF (No Transitive Dependency):** Non-key attributes depend only on the key, not another non-key attribute. Unnormalized flaw: storing `tag_name` and `tag_colour` inside `shows` would repeat them across rows and cause update anomalies. Moving them to `tags` fixes this.
- **BCNF:** In `show_dates` and `bookings`, every determinant (`id`, `(show_id, show_day, gates_open)`, `pass_code`) is a candidate key.
- **Deliberate Denormalization (Price Snapshot):** `orders.subtotal`, `orders.total_amount`, and `order_items.unit_price` store historical money values at checkout time so future edits to `ticket_types.price` never alter past receipts.
- **Functional Dependencies:**
  - `members`: `id → display_name, email, role, is_active` ; `email → id, pass_hash`
  - `shows`: `id → headline, details, tag_id, seat_limit, show_status`
  - `bookings`: `id → member_id, show_id, pass_code, booking_state` ; `pass_code → id, show_id`
  - `ticket_types`: `id → show_id, ticket_name, ticket_kind, price`

---

## 13.7 DDL — Data Definition Language

- **`CREATE TABLE`:** See `bookings` in `database/schema.sql`.
- **`ALTER TABLE` (`database/alter_examples.sql`):** PostgreSQL uses `ALTER TABLE ... ALTER COLUMN ... TYPE` instead of MySQL's `MODIFY`. Implemented in `database/alter_examples.sql`:
  - `ALTER TABLE ticket_types ADD CONSTRAINT fk_ticket_unlock_promo FOREIGN KEY (unlock_promo_id) REFERENCES promo_codes(id) ON DELETE SET NULL;`
  - `ALTER TABLE shows ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE;`
  - `ALTER TABLE members ALTER COLUMN phone TYPE VARCHAR(20);` *(MODIFY equivalent)*
  - `ALTER TABLE bookings ADD CONSTRAINT chk_pass_code_length CHECK (char_length(pass_code) >= 6);`
- **`TRUNCATE` vs `DELETE`:** `DELETE` removes rows one-by-one, fires `DELETE` triggers, and supports `WHERE`; `TRUNCATE` deallocates all pages immediately without `WHERE`.

---

## 13.8 DML & CRUD Operations

| Table | Create (`INSERT`) | Read (`SELECT`) | Update (`UPDATE`) | Delete (`DELETE` / Soft) |
|---|---|---|---|---|
| `members` | `POST /api/auth/join`, `POST /api/members` | `GET /api/members` | `PUT /api/members/:id` | Hard `DELETE` or `is_active = FALSE` |
| `shows` | `POST /api/shows` | `GET /api/shows`, `GET /api/shows/:id` | `PUT /api/shows/:id` | Soft `called_off` if bookings exist |
| `bookings` | `POST /api/checkout`, `POST /api/bookings/manual` | `GET /api/bookings/mine` | `PUT /api/bookings/:id/cancel` | Soft `booking_state = 'cancelled'` |
| `orders` | `POST /api/checkout` | `GET /api/orders` | `PUT /api/orders/:id/mark-paid` | `refunds` + `pay_state = 'refunded'` |
| `checkins` | `POST /api/checkin` | `GET /api/checkin/show/:showId` | `ON CONFLICT DO UPDATE` | Cascade on booking delete |
| `tags` / `venues` | `POST /api/tags`, `POST /api/venues` | `GET /api/tags`, `GET /api/venues` | `PUT /api/tags/:id`, `PUT /api/venues/:id` | Hard `DELETE` (blocked if in use) |

---

## 13.9 Joins — All 6 Types With Festora Queries

1. **`INNER JOIN`** *(used in `views.sql` → `guest_show_details` & `showModule.js`)*: Returns rows matching in both tables.
2. **`LEFT JOIN`** *(used in `views.sql` → `show_checkin_summary`, `show_booking_summary`)*: Preserves all left rows (e.g. shows with 0 check-ins).
3. **`RIGHT JOIN`** *(viva query #9 in `database/sample_queries.sql`)*: Preserves all `tags` even with 0 shows.
4. **`FULL OUTER JOIN`** *(viva query #10 in `database/sample_queries.sql`)*: Preserves unmatched `members` and `bookings`.
5. **`CROSS JOIN`** *(viva query #11 in `database/sample_queries.sql`)*: Cartesian product `tags × venues`.
6. **`SELF JOIN`** *(viva query #12 in `database/sample_queries.sql`)*: Pairs of shows under the same `organizer_id`.

---

## 13.10 Aggregates, `GROUP BY`, `HAVING`, `ORDER BY`, `LIMIT/OFFSET`

Implemented in `server/src/domain/insightQueries.js` and `database/views.sql` (`COUNT`, `SUM`, `AVG`, `ROUND`, `FILTER (WHERE ...)`), and paginated with `LIMIT $1 OFFSET $2` (`limit=12` default) across `memberModule.js`, `showModule.js`, `orderModule.js`, and `bookingModule.js`.

---

## 13.11 Subqueries

All 5 subquery types are demonstrated in `database/sample_queries.sql` (Queries #15–#19): Scalar subquery (`show_revenue`), `IN` subquery (multi-show guests), `EXISTS` correlated subquery (0-booking shows), `ALL` subquery (seat_limit > all seminar halls), and Derived Table in `FROM` (above-average shows).

---

## 13.12 Views, Functions, Triggers, Indexes

- **Views (7):** `show_booking_summary`, `guest_show_details`, `show_checkin_summary`, `monthly_booking_stats`, `ticket_sales_summary`, `promo_usage_summary`, `order_summary`.
- **Functions (5):** `get_free_seats(UUID)`, `get_show_booking_stats(UUID)`, `get_guests_for_show(UUID)`, `get_ticket_remaining(UUID)`, `validate_promo(TEXT, UUID)`.
- **Triggers (6):** `fn_refresh_updated_at` (on `members`, `shows`, `orders`), `fn_log_show_changes`, `fn_log_booking_changes`, `fn_alert_on_booking`, `fn_increment_promo_usage`, `fn_alert_on_waitlist_offer`.
- **Indexes (18):** B-tree indexes on FK, lookup, and filter columns (`idx_members_email`, `idx_bookings_pass_code`, `idx_shows_status`, etc.). PostgreSQL uses non-clustered B-tree indexes by default; excessive indexes slow down `INSERT`/`UPDATE` writes.

---

## 13.13 Transactions & ACID (`server/src/domain/checkoutTransaction.js`)

`POST /api/checkout` executes inside `BEGIN ... COMMIT` (with `ROLLBACK` on any failure):
- **Atomicity:** Order, `order_items`, `bookings`, `booking_addons`, `registration_answers`, and `alerts` succeed or roll back together.
- **Consistency:** Enforces `show_status`, `booking_cutoff`, promo validity, `get_free_seats(show_id)`, and `get_ticket_remaining(ticket_type_id)`.
- **Isolation:** Uses PostgreSQL default `READ COMMITTED` + pessimistic row locking (`SELECT ... FROM shows WHERE id = $1 FOR UPDATE`), then locks `ticket_types` sorted by `ticket_type_id` to prevent deadlocks.
- **Durability:** Committed rows persist in PostgreSQL WAL.

---

## 13.14 Sample Viva Queries (`database/sample_queries.sql`)

All 30 numbered queries in [`database/sample_queries.sql`](database/sample_queries.sql) cover:
1. `CREATE TABLE` | 2. `ALTER / DROP` | 3. `INSERT` | 4. `UPDATE` | 5. `DELETE` | 6. `SELECT + WHERE + ORDER BY + LIMIT/OFFSET` | 7. `INNER JOIN` | 8. `LEFT JOIN` | 9. `RIGHT JOIN` | 10. `FULL OUTER JOIN` | 11. `CROSS JOIN` | 12. `SELF JOIN` | 13. `COUNT/SUM/AVG/MIN/MAX` | 14. `GROUP BY + HAVING` | 15. Scalar Subquery | 16. `IN` Subquery | 17. `EXISTS` Subquery | 18. `ALL` Subquery | 19. Derived Table | 20. View `show_booking_summary` | 21. View `ticket_sales_summary` | 22. Functions `get_free_seats` & `validate_promo` | 23. `BEGIN / ROLLBACK` Transaction | 24. `UNION` | 25. `CASE` | 26. String/Date Functions | 27. `DISTINCT` | 28. `BETWEEN` | 29. `ILIKE` | 30. `IS NULL`.

---

## 13.15 Concept Checklist / Count Table

| Concept | Used? | Count in Project | Where (File / Table / Endpoint) |
|---|---|---|---|
| Tables | Yes | 22 | `database/schema.sql` |
| Primary Keys | Yes | 22 | `id UUID PRIMARY KEY` on all 22 tables |
| Foreign Keys | Yes | 32 | `REFERENCES` across `schema.sql` & `alter_examples.sql` |
| Candidate / Alternate Keys | Yes | 12+ | `email`, `slug`, `tag_name`, `code`, `pass_code`, composite pairs |
| Composite Unique Keys | Yes | 7 | `show_dates`, `show_crew`, `order_items`, `bookings`, `booking_addons`, `registration_answers`, `waitlist_entries` |
| CHECK Constraints | Yes | 20+ | `members`, `venues`, `shows`, `show_dates`, `ticket_types`, `addons`, `promo_codes`, `orders`, `order_items`, `bookings`, `checkins`, `refunds` |
| Normalization (1NF/2NF/3NF/BCNF) | Yes | All 22 | `DATABASE.md` §13.6 |
| DDL (`CREATE`, `ALTER`, `DROP`) | Yes | 3 files | `schema.sql`, `alter_examples.sql`, `sample_queries.sql` |
| DML (`INSERT`, `UPDATE`, `DELETE`) | Yes | All modules | `server/src/modules/*.js` |
| Joins (6 types) | Yes | 6 | `views.sql`, `showModule.js`, `sample_queries.sql` |
| Aggregates + `GROUP BY` / `HAVING` | Yes | 7+ | `views.sql`, `insightQueries.js`, `sample_queries.sql` |
| Subqueries (5 types) | Yes | 5+ | `views.sql`, `sample_queries.sql` (#15–#19) |
| Views | Yes | 7 | `database/views.sql` |
| Stored Functions | Yes | 5 | `database/functions.sql` |
| Triggers | Yes | 6 | `database/triggers.sql` |
| Indexes | Yes | 18 | `database/schema.sql` |
| ACID Transactions (`FOR UPDATE`) | Yes | 3 | `server/src/domain/checkoutTransaction.js` |
| `UNION`, `CASE`, `DISTINCT`, Pagination | Yes | All | `sample_queries.sql` (#6, #24, #25, #27) & list APIs (`limit=12`) |

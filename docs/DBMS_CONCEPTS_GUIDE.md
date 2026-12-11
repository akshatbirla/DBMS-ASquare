# Festora — Complete DBMS Concepts Guide (Viva & Practical Reference)

This document explains every Database Management System (DBMS) concept implemented in **Festora** (`festora_db` on PostgreSQL 15+), with exact table names and SQL examples from this project.

---

## 1. Relational Model & Keys

### 1.1 Primary Key (PK)
Uniquely identifies every row in a table (`NOT NULL` + `UNIQUE`).
- **Implementation:** Every table uses a UUID surrogate primary key: `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`.
- **Example:** `members.id`, `shows.id`, `bookings.id`.

### 1.2 Foreign Key (FK) & Referential Integrity
Links a child table column to a parent table primary key, preventing orphan records.
- **Implementation & Referential Actions in Festora:**
  - `ON DELETE RESTRICT` (`shows.tag_id → tags.id`, `shows.made_by → members.id`): Prevents deleting a tag or creator while shows still reference them.
  - `ON UPDATE CASCADE` (`shows.tag_id → tags.id`): Propagates primary key updates automatically.
  - `ON DELETE CASCADE` (`bookings.member_id → members.id`, `show_crew.show_id → shows.id`, `checkins.booking_id → bookings.id`): Removes dependent child rows when the parent is deleted.
  - `ON DELETE SET NULL` (`show_crew.picked_by → members.id`, `checkins.checked_by → members.id`, `activity_log.member_id → members.id`): Keeps audit/check-in history even if the staff member account is removed.

### 1.3 Candidate Key, Composite Key & Unique Constraints
- **Candidate Keys:** `members.email`, `tags.tag_name`, `bookings.pass_code`, `checkins.booking_id`.
- **Composite Unique Constraint:** `UNIQUE(member_id, show_id)` on `bookings` ensures a guest cannot hold two separate booking rows for the same show; `UNIQUE(show_id, crew_id)` on `show_crew` prevents duplicate crew assignments.

---

## 2. Domain & Integrity Constraints (`CHECK`, `NOT NULL`, `DEFAULT`)

- **`NOT NULL`:** Enforced on critical fields (`members.display_name`, `members.email`, `shows.headline`, `bookings.pass_code`).
- **`CHECK` Constraints:**
  - `members.study_year BETWEEN 1 AND 5`
  - `members.role IN ('admin', 'crew', 'guest')`
  - `shows.seat_limit > 0 AND shows.seat_limit <= 5000`
  - `shows.ticket_price >= 0`
  - `shows.show_status IN ('idea', 'live', 'booking_open', 'booking_closed', 'happening', 'wrapped', 'called_off')`
  - `chk_shows_gates_order`: `CHECK (gates_close > gates_open)`
  - `chk_shows_cutoff_before_day`: `CHECK ((booking_cutoff AT TIME ZONE 'UTC')::date <= show_day)`
  - `checkins.checkin_state IN ('in', 'out')`
- **`DEFAULT`:** `DEFAULT NOW()` on `created_at`, `DEFAULT TRUE` on `members.is_active`, `DEFAULT '#FFB020'` on `tags.tag_colour`.

---

## 3. CRUD Operations (Native Parameterized SQL via `pg`)

All database operations use parameterized queries (`$1, $2, ...`) to prevent SQL injection:

- **Create (`INSERT`):**
  ```sql
  INSERT INTO shows (headline, details, tag_id, show_day, gates_open, gates_close, place, seat_limit, booking_cutoff, ticket_price, show_status, made_by)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
  RETURNING *;
  ```
- **Read (`SELECT`):**
  ```sql
  SELECT s.*, t.tag_name, get_free_seats(s.id) AS free_seats
  FROM shows s
  INNER JOIN tags t ON t.id = s.tag_id
  WHERE s.show_status = ANY($1::text[])
  ORDER BY s.show_day ASC
  LIMIT $2 OFFSET $3;
  ```
- **Update (`UPDATE`):**
  ```sql
  UPDATE shows SET details = $1, place = $2, gates_open = $3, gates_close = $4 WHERE id = $5 RETURNING *;
  ```
- **Delete (`DELETE`):**
  ```sql
  DELETE FROM tags WHERE id = $1;
  ```

---

## 4. Normalization (1NF, 2NF, 3NF)

- **1NF (Atomic Values):** No repeating groups or multi-valued attributes. Tags are in `tags`, not comma-separated inside `shows`.
- **2NF (No Partial Dependency):** Every non-key column depends on the entire primary key.
- **3NF (No Transitive Dependency):** `tag_name` depends only on `tags.id`, not on `shows.id`. `display_name` and `email` live only in `members`, not duplicated in `bookings`.

---

## 5. SQL Joins

- **`INNER JOIN`:** Used in `guest_show_details` view to combine `bookings`, `members`, and `shows`.
- **`LEFT JOIN`:** Used in `show_booking_summary` and `show_checkin_summary` so shows with `0` bookings or `0` check-ins still appear in reports.
- **`RIGHT JOIN`:** Demonstrated in `sample_queries.sql` to list all `tags` even when no `shows` belong to a tag.
- **`FULL OUTER JOIN`:** Demonstrated in `sample_queries.sql` between `bookings` and `checkins`.

---

## 6. Aggregate Functions, `GROUP BY`, `HAVING`, Subqueries & Window Functions

- **Aggregates (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `ROUND`):** Used across `insightQueries.js` and `views.sql` (with `FILTER (WHERE ...)` for conditional counts).
- **`GROUP BY` & `HAVING`:** Used to compute per-tag show counts and filter tags or shows exceeding thresholds.
- **Subqueries:** Used in `sample_queries.sql` to find shows with above-average bookings and guests holding passes for multiple shows.
- **Window Functions (`RANK() OVER (PARTITION BY ...)`):** Used to rank the most popular show per tag.

---

## 7. Views (`database/views.sql`)

Virtual tables that encapsulate complex joins and aggregations:
1. `show_booking_summary` — live bookings, free seats, and fill percentage per show.
2. `guest_show_details` — joined guest, booking, and show roster.
3. `show_checkin_summary` — attendance turnout percentage per show.
4. `monthly_booking_stats` — monthly booking volume, distinct shows, and distinct guests.

---

## 8. Stored Functions (`database/functions.sql`)

Reusable PL/pgSQL and SQL functions executed inside the database engine:
1. `get_free_seats(p_show_id UUID) RETURNS INT` — computes `seat_limit - active_bookings`.
2. `get_show_booking_stats(p_show_id UUID) RETURNS TABLE(...)` — returns total, live, cancelled, free, and fill %.
3. `get_guests_for_show(p_show_id UUID) RETURNS TABLE(...)` — returns the complete guest + check-in roster for a show.

---

## 9. Triggers (`database/triggers.sql`)

Event-driven procedures fired automatically by PostgreSQL:
1. `trg_members_updated_at` & `trg_shows_updated_at` (`BEFORE UPDATE`) — auto-updates `updated_at = NOW()`.
2. `trg_log_show_changes` (`AFTER INSERT OR UPDATE OR DELETE`) — records show lifecycle mutations in `activity_log`.
3. `trg_log_booking_changes` (`AFTER INSERT OR UPDATE`) — records pass booking/cancellation/check-in state changes in `activity_log`.
4. `trg_alert_on_booking` (`AFTER INSERT`) — automatically inserts a confirmation alert into `alerts` whenever a booking row is created.

---

## 10. Indexing (`database/schema.sql`)

B-tree indexes speed up `WHERE`, `JOIN`, and `ORDER BY` clauses:
- Unique indexes on `members(email)`, `checkins(booking_id)`
- Single-column indexes on `members(role)`, `shows(tag_id)`, `shows(show_day)`, `shows(show_status)`, `shows(made_by)`, `bookings(member_id)`, `bookings(show_id)`, `bookings(booking_state)`, `show_crew(show_id)`, `show_crew(crew_id)`
- Composite indexes on `alerts(member_id, seen)` and `activity_log(thing_type, thing_id)`.

---

## 11. Transactions, ACID Properties & Concurrency Control

The booking endpoint (`POST /api/bookings` in `server/src/domain/bookingTransaction.js`) demonstrates full **ACID** compliance:
- **Atomicity:** Wrapped in `BEGIN ... COMMIT` with `ROLLBACK` on any validation or capacity failure.
- **Consistency:** Enforces `show_status`, `booking_cutoff`, duplicate check, and `get_free_seats(show_id) > 0`.
- **Isolation (Concurrency Control):** Uses **pessimistic row-level locking** (`SELECT * FROM shows WHERE id = $1 FOR UPDATE`) so two guests booking the last seat simultaneously are serialized by PostgreSQL — zero overbooking is possible.
- **Durability:** Once `COMMIT` succeeds, the `bookings` row, `activity_log` entry, and `alerts` row are permanently persisted.

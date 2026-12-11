# Festora — Database Design & Normalization

## 1. Tables Overview (`festora_db`)

| Table | Purpose | Primary Key | Foreign Keys |
|---|---|---|---|
| `members` | Portal users (`admin`, `crew`, `guest`) | `id` (UUID) | — |
| `tags` | Show categories (`Music`, `Tech`, etc.) | `id` (UUID) | — |
| `shows` | Campus events and stage schedules | `id` (UUID) | `tag_id → tags.id`, `made_by → members.id` |
| `show_crew` | M:N assignment of crew leads to shows | `id` (UUID) | `show_id → shows.id`, `crew_id → members.id`, `picked_by → members.id` |
| `bookings` | Guest pass reservations | `id` (UUID) | `member_id → members.id`, `show_id → shows.id` |
| `checkins` | Gate attendance (1:1 with `bookings`) | `id` (UUID) | `booking_id → bookings.id`, `checked_by → members.id` |
| `alerts` | In-app member notifications | `id` (UUID) | `member_id → members.id` |
| `activity_log` | Trigger-populated audit trail | `id` (UUID) | `member_id → members.id` |
| `reset_tokens` | SHA-256 hashed password reset tokens | `id` (UUID) | `member_id → members.id` |

## 2. Relationships & Referential Actions

- **`tags` 1 : N `shows`**: `ON DELETE RESTRICT ON UPDATE CASCADE` — prevents deleting a category that still has shows.
- **`members` 1 : N `shows`**: `made_by` uses `ON DELETE RESTRICT` — preserves show creator accountability.
- **`shows` M : N `members` (via `show_crew`)**: `ON DELETE CASCADE` with `UNIQUE(show_id, crew_id)` — prevents duplicate crew assignment.
- **`members` 1 : N `bookings` & `shows` 1 : N `bookings`**: `ON DELETE CASCADE` with `UNIQUE(member_id, show_id)` — one booking row per member per show.
- **`bookings` 1 : 1 `checkins`**: `booking_id` has `UNIQUE` + `ON DELETE CASCADE` — guarantees at most one check-in record per pass.

## 3. Normalization Proof (1NF, 2NF, 3NF)

### First Normal Form (1NF)
- Every column holds atomic, single values (no arrays, no comma-separated lists).
- `members.phone` stores a single phone number; `tags` is its own table rather than storing comma-separated tags inside `shows`.
- Every table has a non-null UUID primary key (`id`).

### Second Normal Form (2NF)
- All tables are in 1NF and use single-column surrogate UUID primary keys (`id`), so no partial dependency on a composite primary key can exist.
- Even on natural candidate keys such as `(member_id, show_id)` in `bookings`, `booked_on`, `pass_code`, `booking_state`, and `pay_state` depend on the full `(member_id, show_id)` pair, not on `member_id` alone or `show_id` alone.

### Third Normal Form (3NF)
- No non-key attribute depends transitively on another non-key attribute:
  - `tag_name`, `tag_note`, and `tag_colour` live only in `tags` (not repeated in `shows`).
  - `display_name`, `email`, and `phone` live only in `members` (not repeated in `bookings` or `checkins`).
  - `headline`, `show_day`, and `place` live only in `shows` (not repeated in `bookings`).

### Key Functional Dependencies
- `member_id → display_name, email, phone, pass_hash, college, stream, study_year, role, is_active`
- `tag_id → tag_name, tag_note, tag_colour`
- `show_id → headline, details, tag_id, show_day, gates_open, gates_close, place, seat_limit, booking_cutoff, ticket_price, show_status, made_by`
- `(member_id, show_id) → booking_id, pass_code, booked_on, booking_state, pay_state`
- `booking_id → checkin_id, checkin_state, checked_by, checked_at`

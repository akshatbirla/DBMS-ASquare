# Festora — Entity-Relationship Diagram

Matches [`database/schema.sql`](../database/schema.sql) exactly.

```mermaid
erDiagram
    MEMBERS ||--o{ SHOWS : "creates (made_by)"
    TAGS ||--o{ SHOWS : "categorizes (tag_id)"
    SHOWS ||--o{ SHOW_CREW : "assigned via"
    MEMBERS ||--o{ SHOW_CREW : "assigned as crew (crew_id)"
    MEMBERS ||--o{ SHOW_CREW : "picked by (picked_by)"
    MEMBERS ||--o{ BOOKINGS : "holds pass"
    SHOWS ||--o{ BOOKINGS : "reserved for"
    BOOKINGS ||--o| CHECKINS : "verified by (1:1)"
    MEMBERS ||--o{ CHECKINS : "marked by (checked_by)"
    MEMBERS ||--o{ ALERTS : "receives"
    MEMBERS ||--o{ ACTIVITY_LOG : "actor"
    MEMBERS ||--o{ RESET_TOKENS : "requests"

    MEMBERS {
        uuid id PK
        varchar display_name
        varchar email UK
        varchar phone
        text pass_hash
        varchar college
        varchar stream
        int study_year
        varchar role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    TAGS {
        uuid id PK
        varchar tag_name UK
        text tag_note
        varchar tag_colour
        timestamptz created_at
    }

    SHOWS {
        uuid id PK
        varchar headline
        text details
        uuid tag_id FK
        date show_day
        time gates_open
        time gates_close
        varchar place
        int seat_limit
        timestamptz booking_cutoff
        numeric ticket_price
        text poster_url
        varchar show_status
        uuid made_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    SHOW_CREW {
        uuid id PK
        uuid show_id FK
        uuid crew_id FK
        uuid picked_by FK
        timestamptz picked_at
        timestamptz created_at
    }

    BOOKINGS {
        uuid id PK
        uuid member_id FK
        uuid show_id FK
        timestamptz booked_on
        varchar pass_code UK
        varchar booking_state
        varchar pay_state
        timestamptz created_at
    }

    CHECKINS {
        uuid id PK
        uuid booking_id FK,UK
        varchar checkin_state
        uuid checked_by FK
        timestamptz checked_at
        timestamptz created_at
    }

    ALERTS {
        uuid id PK
        uuid member_id FK
        varchar heading
        text body
        boolean seen
        timestamptz created_at
    }

    ACTIVITY_LOG {
        uuid id PK
        uuid member_id FK
        varchar deed
        varchar thing_type
        uuid thing_id
        text note
        timestamptz created_at
    }

    RESET_TOKENS {
        uuid id PK
        uuid member_id FK
        text token_hash
        timestamptz expires_at
        boolean spent
        timestamptz created_at
    }
```

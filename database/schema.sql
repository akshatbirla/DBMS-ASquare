-- ============================================================================
-- Festora Campus Event Portal — PostgreSQL Schema (festora_db)
-- Target: SECOND, SEPARATE Supabase / PostgreSQL project (festora-db-2)
-- Run order:
--   1. schema.sql -> 2. alter_examples.sql -> 3. views.sql
--   -> 4. functions.sql -> 5. triggers.sql -> 6. seeds.sql
-- Total Tables: 22
-- ============================================================================

-- Note: gen_random_uuid() is built-in in PostgreSQL 13+ (no pgcrypto extension needed)

-- 1. MEMBERS: Stores all portal users (Control Room=admin, Crew Lead=crew, Guest=guest)
CREATE TABLE IF NOT EXISTS members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(15),
    pass_hash TEXT NOT NULL,
    college VARCHAR(150),
    stream VARCHAR(100),
    study_year INT CHECK (study_year BETWEEN 1 AND 5),
    role VARCHAR(20) NOT NULL DEFAULT 'guest' CHECK (role IN ('admin', 'crew', 'guest')),
    marketing_opt_in BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Why: Fast O(log n) lookup by email during sign-in and duplicate-email check on join
CREATE UNIQUE INDEX IF NOT EXISTS idx_members_email ON members (email);
-- Why: Fast filtering by role in People Manager and crew assignment queries
CREATE INDEX IF NOT EXISTS idx_members_role ON members (role);

-- 2. ORGANIZERS: Public organizer profile linked to a member owner
CREATE TABLE IF NOT EXISTS organizers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    org_name VARCHAR(150) NOT NULL,
    slug VARCHAR(80) NOT NULL UNIQUE,
    bio TEXT,
    logo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. VENUES: Reusable physical or online venues for campus shows
CREATE TABLE IF NOT EXISTS venues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    venue_name VARCHAR(150) NOT NULL,
    address TEXT,
    city VARCHAR(80),
    capacity INT CHECK (capacity > 0),
    is_online BOOLEAN DEFAULT FALSE,
    meeting_link TEXT,
    created_by UUID REFERENCES members(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TAGS: Show categories separated into own table for 3NF
CREATE TABLE IF NOT EXISTS tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_name VARCHAR(80) NOT NULL UNIQUE,
    tag_note TEXT,
    tag_colour VARCHAR(7) DEFAULT '#FFB020',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. SHOWS: Core events / concerts / workshops / hackathons
CREATE TABLE IF NOT EXISTS shows (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    headline VARCHAR(200) NOT NULL,
    details TEXT NOT NULL,
    tag_id UUID NOT NULL REFERENCES tags(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    organizer_id UUID REFERENCES organizers(id) ON DELETE SET NULL,
    venue_id UUID REFERENCES venues(id) ON DELETE SET NULL,
    place VARCHAR(200) NOT NULL,
    seat_limit INT NOT NULL CHECK (seat_limit > 0 AND seat_limit <= 5000),
    booking_cutoff TIMESTAMPTZ NOT NULL,
    ticket_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (ticket_price >= 0),
    poster_url TEXT,
    lineup TEXT,
    schedule_note TEXT,
    show_status VARCHAR(30) NOT NULL DEFAULT 'idea' CHECK (
        show_status IN ('idea', 'live', 'booking_open', 'booking_closed', 'happening', 'wrapped', 'called_off')
    ),
    is_recurring BOOLEAN DEFAULT FALSE,
    made_by UUID NOT NULL REFERENCES members(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Why: Fast filtering of public vs internal statuses
CREATE INDEX IF NOT EXISTS idx_shows_status ON shows (show_status);
-- Why: Fast filtering by category tag on Explore and Tag Manager
CREATE INDEX IF NOT EXISTS idx_shows_tag_id ON shows (tag_id);
-- Why: Fast lookup of shows belonging to an organizer public page
CREATE INDEX IF NOT EXISTS idx_shows_organizer_id ON shows (organizer_id);
-- Why: Fast check for venues referenced by shows before venue deletion
CREATE INDEX IF NOT EXISTS idx_shows_venue_id ON shows (venue_id);

-- 6. SHOW_DATES: Supports one-off and multi-date recurring shows
CREATE TABLE IF NOT EXISTS show_dates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    show_day DATE NOT NULL,
    gates_open TIME NOT NULL,
    gates_close TIME NOT NULL,
    date_capacity INT CHECK (date_capacity > 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_show_dates_slot UNIQUE (show_id, show_day, gates_open),
    CONSTRAINT chk_show_dates_gates CHECK (gates_close > gates_open)
);
-- Why: Fast chronological sorting and filtering by show date
CREATE INDEX IF NOT EXISTS idx_show_dates_show_day ON show_dates (show_id, show_day);

-- 7. SHOW_CREW: M:N junction assigning Crew Leads to shows
CREATE TABLE IF NOT EXISTS show_crew (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    crew_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    picked_by UUID REFERENCES members(id) ON DELETE SET NULL,
    picked_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_show_crew_pair UNIQUE (show_id, crew_id)
);

-- 8. TICKET_TYPES: Free, paid, donation, tiered, and promo-unlocked tickets per show
-- Note: FK on unlock_promo_id is added in alter_examples.sql to demonstrate ALTER TABLE
CREATE TABLE IF NOT EXISTS ticket_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    ticket_name VARCHAR(100) NOT NULL,
    ticket_kind VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (ticket_kind IN ('free', 'paid', 'donation', 'tiered')),
    price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    min_donation NUMERIC(10, 2) CHECK (min_donation >= 0),
    max_donation NUMERIC(10, 2) CHECK (max_donation >= min_donation),
    quantity_limit INT CHECK (quantity_limit > 0),
    per_order_limit INT NOT NULL DEFAULT 10 CHECK (per_order_limit > 0),
    sale_start TIMESTAMPTZ,
    sale_end TIMESTAMPTZ,
    is_hidden BOOLEAN DEFAULT FALSE,
    unlock_promo_id UUID,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_ticket_types_show_name UNIQUE (show_id, ticket_name)
);
-- Why: Fast retrieval of ticket tiers for a show page
CREATE INDEX IF NOT EXISTS idx_ticket_types_show_id ON ticket_types (show_id);

-- 9. ADDONS: Optional merchandise / food coupons per show
CREATE TABLE IF NOT EXISTS addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    addon_name VARCHAR(100) NOT NULL,
    addon_price NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (addon_price >= 0),
    stock_limit INT CHECK (stock_limit >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_addons_show_name UNIQUE (show_id, addon_name)
);

-- 10. PROMO_CODES: Percentage or flat discounts, optionally scoped to a show
CREATE TABLE IF NOT EXISTS promo_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id UUID REFERENCES shows(id) ON DELETE CASCADE,
    code VARCHAR(40) NOT NULL UNIQUE,
    discount_kind VARCHAR(20) NOT NULL CHECK (discount_kind IN ('percent', 'flat')),
    discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
    usage_limit INT CHECK (usage_limit > 0),
    times_used INT NOT NULL DEFAULT 0 CHECK (times_used >= 0),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT chk_promo_percent_cap CHECK (
        (discount_kind = 'percent' AND discount_value <= 100) OR discount_kind = 'flat'
    )
);
-- Why: Fast case-insensitive / exact lookup of promo codes during checkout
CREATE UNIQUE INDEX IF NOT EXISTS idx_promo_codes_code ON promo_codes (code);

-- 11. REGISTRATION_QUESTIONS: Custom checkout questions per show
CREATE TABLE IF NOT EXISTS registration_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    question_text VARCHAR(300) NOT NULL,
    question_kind VARCHAR(20) NOT NULL CHECK (question_kind IN ('text', 'single_choice', 'yes_no')),
    choices TEXT,
    is_required BOOLEAN DEFAULT FALSE,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. ORDERS: Financial checkout summary (stores historical price snapshot)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    promo_id UUID REFERENCES promo_codes(id) ON DELETE SET NULL,
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    pay_state VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (
        pay_state IN ('free', 'pending', 'paid', 'refunded', 'partially_refunded')
    ),
    pay_method VARCHAR(30) DEFAULT 'offline' CHECK (pay_method IN ('free', 'offline', 'online_demo')),
    marketing_opt_in BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Why: Fast lookup of a guest's order history (/my/orders)
CREATE INDEX IF NOT EXISTS idx_orders_member_id ON orders (member_id);
-- Why: Fast filtering of orders per show in Order Manager
CREATE INDEX IF NOT EXISTS idx_orders_show_id ON orders (show_id);

-- 13. ORDER_ITEMS: Line items per ticket type within an order
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    ticket_type_id UUID NOT NULL REFERENCES ticket_types(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_order_items_pair UNIQUE (order_id, ticket_type_id)
);

-- 14. BOOKINGS: Individual attendee passes with unique pass_code
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    show_date_id UUID REFERENCES show_dates(id) ON DELETE SET NULL,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    ticket_type_id UUID REFERENCES ticket_types(id) ON DELETE SET NULL,
    booked_on TIMESTAMPTZ DEFAULT NOW(),
    pass_code VARCHAR(12) NOT NULL UNIQUE,
    booking_state VARCHAR(20) NOT NULL DEFAULT 'booked' CHECK (
        booking_state IN ('booked', 'waitlisted', 'cancelled', 'checked_in', 'no_show')
    ),
    pay_state VARCHAR(20) NOT NULL DEFAULT 'free' CHECK (
        pay_state IN ('free', 'pending', 'paid', 'refunded')
    ),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_bookings_member_show_ticket UNIQUE (member_id, show_id, ticket_type_id)
);
-- Why: Fast retrieval of a guest's passes (/my/passes)
CREATE INDEX IF NOT EXISTS idx_bookings_member_id ON bookings (member_id);
-- Why: Fast capacity calculation and guest roster queries per show
CREATE INDEX IF NOT EXISTS idx_bookings_show_id ON bookings (show_id);
-- Why: Instant scanner-style lookup by pass_code during gate check-in
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_pass_code ON bookings (pass_code);
-- Why: Fast filtering by booking_state (booked, cancelled, checked_in, no_show)
CREATE INDEX IF NOT EXISTS idx_bookings_state ON bookings (booking_state);

-- 15. BOOKING_ADDONS: M:N junction between bookings and addons
CREATE TABLE IF NOT EXISTS booking_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    addon_id UUID NOT NULL REFERENCES addons(id) ON DELETE RESTRICT,
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_booking_addons_pair UNIQUE (booking_id, addon_id)
);

-- 16. REGISTRATION_ANSWERS: Checkout question responses linked to a booking
CREATE TABLE IF NOT EXISTS registration_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES registration_questions(id) ON DELETE CASCADE,
    answer_text TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_reg_answers_pair UNIQUE (booking_id, question_id)
);

-- 17. WAITLIST_ENTRIES: Queue for sold-out shows
CREATE TABLE IF NOT EXISTS waitlist_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    show_id UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
    ticket_type_id UUID REFERENCES ticket_types(id) ON DELETE SET NULL,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    wait_state VARCHAR(20) NOT NULL DEFAULT 'waiting' CHECK (
        wait_state IN ('waiting', 'offered', 'converted', 'left')
    ),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_waitlist_member_show UNIQUE (member_id, show_id)
);
-- Why: Fast FIFO lookup of waiting guests when a seat frees up
CREATE INDEX IF NOT EXISTS idx_waitlist_show_state ON waitlist_entries (show_id, wait_state);

-- 18. CHECKINS: 1:1 gate attendance record per booking
CREATE TABLE IF NOT EXISTS checkins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
    checkin_state VARCHAR(20) NOT NULL CHECK (checkin_state IN ('in', 'out')),
    checked_by UUID REFERENCES members(id) ON DELETE SET NULL,
    checked_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Why: Enforces 1:1 relationship and speeds up check-in upserts
CREATE UNIQUE INDEX IF NOT EXISTS idx_checkins_booking_id ON checkins (booking_id);

-- 19. REFUNDS: Full or partial refund audit records per order
CREATE TABLE IF NOT EXISTS refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    refund_amount NUMERIC(10, 2) NOT NULL CHECK (refund_amount > 0),
    refund_kind VARCHAR(20) NOT NULL CHECK (refund_kind IN ('full', 'partial')),
    reason TEXT,
    processed_by UUID REFERENCES members(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 20. ALERTS: In-app notifications for members
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    heading VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    seen BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
-- Why: Fast unread alert count and inbox loading per member
CREATE INDEX IF NOT EXISTS idx_alerts_member_seen ON alerts (member_id, seen);

-- 21. ACTIVITY_LOG: Trigger-populated audit trail
CREATE TABLE IF NOT EXISTS activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES members(id) ON DELETE SET NULL,
    deed VARCHAR(100) NOT NULL,
    thing_type VARCHAR(50) NOT NULL,
    thing_id UUID,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. RESET_TOKENS: SHA-256 hashed single-use password reset tokens
CREATE TABLE IF NOT EXISTS reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    spent BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

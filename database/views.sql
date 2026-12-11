-- ============================================================================
-- Festora Campus Event Portal — PostgreSQL Views (festora_db)
-- Run after alter_examples.sql
-- Total Views: 7
-- ============================================================================

-- 1. show_booking_summary: Show, tag, venue, organizer, capacity, bookings & fill %
CREATE OR REPLACE VIEW show_booking_summary AS
SELECT
    s.id AS show_id,
    s.headline,
    t.tag_name,
    t.tag_colour,
    v.venue_name,
    o.org_name,
    o.slug AS organizer_slug,
    (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day,
    s.place,
    s.show_status,
    s.seat_limit,
    s.ticket_price,
    COUNT(b.id)::INT AS total_bookings,
    COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in'))::INT AS live_bookings,
    GREATEST(s.seat_limit - COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in'))::INT, 0) AS free_seats,
    ROUND(
        (COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in')) * 100.0) / NULLIF(s.seat_limit, 0),
        2
    ) AS fill_pct
FROM shows s
INNER JOIN tags t ON t.id = s.tag_id
LEFT JOIN venues v ON v.id = s.venue_id
LEFT JOIN organizers o ON o.id = s.organizer_id
LEFT JOIN bookings b ON b.show_id = s.id
GROUP BY s.id, s.headline, t.tag_name, t.tag_colour, v.venue_name, o.org_name, o.slug, s.place, s.show_status, s.seat_limit, s.ticket_price;

-- 2. guest_show_details: Multi-table join of booking + member + show + ticket_type + order
CREATE OR REPLACE VIEW guest_show_details AS
SELECT
    b.id AS booking_id,
    b.pass_code,
    b.booked_on,
    b.booking_state,
    b.pay_state,
    m.id AS member_id,
    m.display_name,
    m.email,
    m.phone,
    m.stream,
    m.study_year,
    s.id AS show_id,
    s.headline,
    s.place,
    (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day,
    tt.id AS ticket_type_id,
    tt.ticket_name,
    tt.ticket_kind,
    o.id AS order_id,
    o.total_amount AS order_total
FROM bookings b
INNER JOIN members m ON m.id = b.member_id
INNER JOIN shows s ON s.id = b.show_id
LEFT JOIN ticket_types tt ON tt.id = b.ticket_type_id
LEFT JOIN orders o ON o.id = b.order_id;

-- 3. show_checkin_summary: Attendance turnout stats per show (LEFT JOIN preserves 0-checkin shows)
CREATE OR REPLACE VIEW show_checkin_summary AS
SELECT
    s.id AS show_id,
    s.headline,
    s.show_status,
    (SELECT MIN(sd.show_day) FROM show_dates sd WHERE sd.show_id = s.id) AS show_day,
    COUNT(b.id) FILTER (WHERE b.booking_state != 'cancelled')::INT AS total_bookings,
    COUNT(c.id) FILTER (WHERE c.checkin_state = 'in')::INT AS in_count,
    COUNT(c.id) FILTER (WHERE c.checkin_state = 'out')::INT AS out_count,
    COALESCE(
        ROUND(
            (COUNT(c.id) FILTER (WHERE c.checkin_state = 'in') * 100.0)
            / NULLIF(COUNT(b.id) FILTER (WHERE b.booking_state != 'cancelled'), 0),
            2
        ),
        0
    ) AS turnout_pct
FROM shows s
LEFT JOIN bookings b ON b.show_id = s.id
LEFT JOIN checkins c ON c.booking_id = b.id
GROUP BY s.id, s.headline, s.show_status;

-- 4. monthly_booking_stats: Bookings, distinct shows/members, and revenue per month
CREATE OR REPLACE VIEW monthly_booking_stats AS
SELECT
    TO_CHAR(DATE_TRUNC('month', b.booked_on), 'YYYY-MM') AS month,
    COUNT(b.id)::INT AS total_bookings,
    COUNT(DISTINCT b.show_id)::INT AS distinct_shows,
    COUNT(DISTINCT b.member_id)::INT AS distinct_members,
    COALESCE(SUM(DISTINCT o.total_amount), 0)::NUMERIC(10, 2) AS revenue
FROM bookings b
LEFT JOIN orders o ON o.id = b.order_id AND o.pay_state IN ('paid', 'partially_refunded', 'pending')
GROUP BY DATE_TRUNC('month', b.booked_on)
ORDER BY DATE_TRUNC('month', b.booked_on) ASC;

-- 5. ticket_sales_summary: Sold quantity, revenue, and remaining per ticket_type
CREATE OR REPLACE VIEW ticket_sales_summary AS
SELECT
    tt.id AS ticket_type_id,
    tt.show_id,
    s.headline,
    tt.ticket_name,
    tt.ticket_kind,
    tt.price,
    tt.quantity_limit,
    COALESCE(SUM(oi.quantity) FILTER (WHERE o.pay_state != 'refunded'), 0)::INT AS sold_qty,
    COALESCE(SUM(oi.line_total) FILTER (WHERE o.pay_state != 'refunded'), 0)::NUMERIC(10, 2) AS revenue,
    CASE
        WHEN tt.quantity_limit IS NULL THEN NULL
        ELSE GREATEST(tt.quantity_limit - COALESCE(SUM(oi.quantity) FILTER (WHERE o.pay_state != 'refunded'), 0)::INT, 0)
    END AS remaining_qty
FROM ticket_types tt
INNER JOIN shows s ON s.id = tt.show_id
LEFT JOIN order_items oi ON oi.ticket_type_id = tt.id
LEFT JOIN orders o ON o.id = oi.order_id
GROUP BY tt.id, tt.show_id, s.headline, tt.ticket_name, tt.ticket_kind, tt.price, tt.quantity_limit;

-- 6. promo_usage_summary: Promo code usage and total discount given
CREATE OR REPLACE VIEW promo_usage_summary AS
SELECT
    p.id AS promo_id,
    p.code,
    p.discount_kind,
    p.discount_value,
    p.usage_limit,
    p.times_used,
    p.is_active,
    p.expires_at,
    COUNT(o.id)::INT AS orders_count,
    COALESCE(SUM(o.discount_amount), 0)::NUMERIC(10, 2) AS total_discount
FROM promo_codes p
LEFT JOIN orders o ON o.promo_id = p.id
GROUP BY p.id, p.code, p.discount_kind, p.discount_value, p.usage_limit, p.times_used, p.is_active, p.expires_at;

-- 7. order_summary: Order + member + show + item count + total + pay_state
CREATE OR REPLACE VIEW order_summary AS
SELECT
    o.id AS order_id,
    o.member_id,
    m.display_name,
    m.email,
    o.show_id,
    s.headline,
    o.subtotal,
    o.discount_amount,
    o.tax_amount,
    o.total_amount,
    o.pay_state,
    o.pay_method,
    o.created_at,
    COALESCE(SUM(oi.quantity), 0)::INT AS items_count
FROM orders o
INNER JOIN members m ON m.id = o.member_id
INNER JOIN shows s ON s.id = o.show_id
LEFT JOIN order_items oi ON oi.order_id = o.id
GROUP BY o.id, o.member_id, m.display_name, m.email, o.show_id, s.headline, o.subtotal, o.discount_amount, o.tax_amount, o.total_amount, o.pay_state, o.pay_method, o.created_at;

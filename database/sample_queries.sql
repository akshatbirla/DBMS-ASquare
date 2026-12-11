-- ============================================================================
-- Festora Campus Event Portal — 30 Viva-Ready Sample SQL Queries
-- One numbered query per core DBMS concept against festora_db.
-- ============================================================================

-- 1. CREATE (DDL): Create a temporary audit summary table
CREATE TABLE IF NOT EXISTS temp_viva_snapshot (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note TEXT NOT NULL,
    captured_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ALTER (DDL): Add a column to the temporary table, then drop it
ALTER TABLE temp_viva_snapshot ADD COLUMN IF NOT EXISTS tag_count INT DEFAULT 0;
DROP TABLE IF EXISTS temp_viva_snapshot;

-- 3. INSERT (DML): Add a new category tag
INSERT INTO tags (tag_name, tag_note, tag_colour)
VALUES ('Photography', 'Campus photo walks and darkroom showcases', '#FFB020')
ON CONFLICT (tag_name) DO NOTHING;

-- 4. UPDATE (DML): Update venue capacity
UPDATE venues SET capacity = 850 WHERE venue_name = 'Main Auditorium';

-- 5. DELETE (DML): Remove the Photography tag (protected by ON DELETE RESTRICT if used)
DELETE FROM tags WHERE tag_name = 'Photography';

-- 6. SELECT + WHERE + ORDER BY + LIMIT/OFFSET (DQL & Pagination): Public booking_open shows
SELECT id, headline, place, seat_limit, ticket_price
FROM shows
WHERE show_status IN ('live', 'booking_open')
ORDER BY created_at DESC
LIMIT 12 OFFSET 0;

-- 7. INNER JOIN: Active bookings with member name, show headline, and ticket tier
SELECT b.pass_code, m.display_name, s.headline, tt.ticket_name, b.booking_state
FROM bookings b
INNER JOIN members m ON m.id = b.member_id
INNER JOIN shows s ON s.id = b.show_id
INNER JOIN ticket_types tt ON tt.id = b.ticket_type_id
WHERE b.booking_state = 'booked';

-- 8. LEFT JOIN: All shows with their booking count (including 0-booking shows)
SELECT s.headline, s.show_status, COUNT(b.id) AS total_bookings
FROM shows s
LEFT JOIN bookings b ON b.show_id = s.id
GROUP BY s.id, s.headline, s.show_status
ORDER BY total_bookings DESC;

-- 9. RIGHT JOIN: All tags and their shows (including tags with no shows)
SELECT s.headline, t.tag_name
FROM shows s
RIGHT JOIN tags t ON t.id = s.tag_id
ORDER BY t.tag_name;

-- 10. FULL OUTER JOIN: Match all members with their bookings
SELECT m.display_name, m.role, b.pass_code, b.booking_state
FROM members m
FULL OUTER JOIN bookings b ON b.member_id = m.id
ORDER BY m.display_name;

-- 11. CROSS JOIN: Cartesian product of tags x venues for festival planning matrix
SELECT t.tag_name, v.venue_name
FROM tags t
CROSS JOIN venues v
ORDER BY t.tag_name, v.venue_name;

-- 12. SELF JOIN: Pairs of different shows managed by the same organizer
SELECT a.headline AS show_one, b.headline AS show_two, a.organizer_id
FROM shows a
INNER JOIN shows b ON a.organizer_id = b.organizer_id AND a.id < b.id;

-- 13. AGGREGATES (COUNT, SUM, AVG, MIN, MAX): Order revenue & ticket pricing summary
SELECT
    COUNT(*) AS total_orders,
    COALESCE(SUM(total_amount), 0) AS gross_revenue,
    ROUND(COALESCE(AVG(total_amount), 0), 2) AS avg_order_value,
    COALESCE(MIN(total_amount), 0) AS min_order,
    COALESCE(MAX(total_amount), 0) AS max_order
FROM orders
WHERE pay_state != 'refunded';

-- 14. GROUP BY + HAVING: Shows with more than 3 active bookings
SELECT s.headline, COUNT(b.id) AS active_bookings
FROM shows s
INNER JOIN bookings b ON b.show_id = s.id
WHERE b.booking_state IN ('booked', 'checked_in')
GROUP BY s.id, s.headline
HAVING COUNT(b.id) > 3
ORDER BY active_bookings DESC;

-- 15. SCALAR SUBQUERY: Each show alongside its total revenue
SELECT
    s.headline,
    (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o WHERE o.show_id = s.id AND o.pay_state != 'refunded') AS show_revenue
FROM shows s
ORDER BY show_revenue DESC;

-- 16. IN SUBQUERY: Guests who hold passes for more than 1 distinct show
SELECT id, display_name, email
FROM members
WHERE id IN (
    SELECT member_id
    FROM bookings
    WHERE booking_state != 'cancelled'
    GROUP BY member_id
    HAVING COUNT(DISTINCT show_id) > 1
);

-- 17. EXISTS CORRELATED SUBQUERY: Shows that have zero bookings
SELECT s.id, s.headline, s.show_status
FROM shows s
WHERE NOT EXISTS (
    SELECT 1 FROM bookings b WHERE b.show_id = s.id
);

-- 18. ANY / ALL SUBQUERY: Shows with seat_limit higher than ALL Seminar Hall venues
SELECT headline, seat_limit
FROM shows
WHERE seat_limit > ALL (
    SELECT capacity FROM venues WHERE venue_name ILIKE '%Seminar%' AND capacity IS NOT NULL
);

-- 19. DERIVED TABLE (Subquery in FROM): Shows with above-average booking counts
SELECT sub.headline, sub.cnt
FROM (
    SELECT s.headline, COUNT(b.id) AS cnt
    FROM shows s
    LEFT JOIN bookings b ON b.show_id = s.id
    GROUP BY s.id, s.headline
) sub
WHERE sub.cnt > (SELECT AVG(cnt2) FROM (SELECT COUNT(*) AS cnt2 FROM bookings GROUP BY show_id) t);

-- 20. VIEW USAGE (show_booking_summary): High-fill shows (>= 50% capacity)
SELECT headline, seat_limit, live_bookings, free_seats, fill_pct
FROM show_booking_summary
WHERE fill_pct >= 50
ORDER BY fill_pct DESC;

-- 21. VIEW USAGE (ticket_sales_summary): Revenue breakdown per ticket tier
SELECT headline, ticket_name, ticket_kind, sold_qty, revenue
FROM ticket_sales_summary
ORDER BY revenue DESC;

-- 22. FUNCTION CALL: Check free seats and promo validity using stored functions
SELECT
    s.headline,
    get_free_seats(s.id) AS free_seats,
    (validate_promo('FEST10', s.id)).*
FROM shows s
LIMIT 3;

-- 23. TRANSACTION EXAMPLE (BEGIN / SAVEPOINT / ROLLBACK): Safe test transaction
BEGIN;
UPDATE tags SET tag_note = 'Temporary test note' WHERE tag_name = 'Concert';
ROLLBACK;

-- 24. UNION: Combined list of member emails and organizer slugs
SELECT email AS identifier, 'member' AS source FROM members
UNION
SELECT slug AS identifier, 'organizer' AS source FROM organizers
ORDER BY identifier;

-- 25. CASE EXPRESSION: Classify shows by price tier
SELECT
    headline,
    ticket_price,
    CASE
        WHEN ticket_price = 0 THEN 'Free Entry'
        WHEN ticket_price <= 150 THEN 'Budget'
        ELSE 'Premium'
    END AS price_band
FROM shows;

-- 26. STRING & DATE FUNCTIONS: Uppercase pass codes and formatted booking month
SELECT
    UPPER(pass_code) AS code,
    TO_CHAR(booked_on, 'YYYY-MM-DD HH24:MI') AS booked_at,
    EXTRACT(DOW FROM booked_on) AS day_of_week
FROM bookings
LIMIT 10;

-- 27. DISTINCT: Unique academic streams among guests
SELECT DISTINCT stream
FROM members
WHERE role = 'guest' AND stream IS NOT NULL
ORDER BY stream;

-- 28. BETWEEN: Shows with base ticket price between 100 and 300
SELECT headline, ticket_price
FROM shows
WHERE ticket_price BETWEEN 100 AND 300;

-- 29. LIKE / ILIKE SEARCH: Case-insensitive search across headlines and places
SELECT headline, place
FROM shows
WHERE headline ILIKE '%live%' OR place ILIKE '%auditorium%';

-- 30. IS NULL: Find online venues (where address IS NULL) or global promo codes (show_id IS NULL)
SELECT code, discount_kind, discount_value
FROM promo_codes
WHERE show_id IS NULL;

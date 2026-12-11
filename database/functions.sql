-- ============================================================================
-- Festora Campus Event Portal — PostgreSQL Stored Functions (festora_db)
-- Run after views.sql
-- Total Functions: 5
-- ============================================================================

-- 1. get_free_seats: Returns remaining seats for a show
CREATE OR REPLACE FUNCTION get_free_seats(p_show_id UUID)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
    v_limit INT;
    v_taken INT;
BEGIN
    SELECT seat_limit INTO v_limit FROM shows WHERE id = p_show_id;
    IF v_limit IS NULL THEN
        RETURN 0;
    END IF;

    SELECT COUNT(*)::INT INTO v_taken
    FROM bookings
    WHERE show_id = p_show_id
      AND booking_state IN ('booked', 'checked_in');

    RETURN GREATEST(v_limit - v_taken, 0);
END;
$$;

-- 2. get_show_booking_stats: Aggregate booking breakdown for a single show
CREATE OR REPLACE FUNCTION get_show_booking_stats(p_show_id UUID)
RETURNS TABLE (
    total INT,
    live INT,
    cancelled INT,
    free INT,
    fill NUMERIC
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_limit INT;
BEGIN
    SELECT seat_limit INTO v_limit FROM shows WHERE id = p_show_id;
    IF v_limit IS NULL THEN
        RETURN QUERY SELECT 0, 0, 0, 0, 0::NUMERIC;
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        COUNT(b.id)::INT AS total,
        COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in'))::INT AS live,
        COUNT(b.id) FILTER (WHERE b.booking_state = 'cancelled')::INT AS cancelled,
        GREATEST(v_limit - COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in'))::INT, 0) AS free,
        ROUND(
            (COUNT(b.id) FILTER (WHERE b.booking_state IN ('booked', 'checked_in')) * 100.0) / NULLIF(v_limit, 0),
            2
        ) AS fill
    FROM bookings b
    WHERE b.show_id = p_show_id;
END;
$$;

-- 3. get_guests_for_show: Full guest roster + ticket type + check-in state for one show
CREATE OR REPLACE FUNCTION get_guests_for_show(p_show_id UUID)
RETURNS TABLE (
    booking_id UUID,
    pass_code VARCHAR,
    member_id UUID,
    display_name VARCHAR,
    email VARCHAR,
    phone VARCHAR,
    stream VARCHAR,
    study_year INT,
    ticket_name VARCHAR,
    booking_state VARCHAR,
    pay_state VARCHAR,
    booked_on TIMESTAMPTZ,
    checkin_state VARCHAR,
    checked_at TIMESTAMPTZ
)
LANGUAGE sql
AS $$
    SELECT
        b.id AS booking_id,
        b.pass_code,
        m.id AS member_id,
        m.display_name,
        m.email,
        m.phone,
        m.stream,
        m.study_year,
        tt.ticket_name,
        b.booking_state,
        b.pay_state,
        b.booked_on,
        c.checkin_state,
        c.checked_at
    FROM bookings b
    INNER JOIN members m ON m.id = b.member_id
    LEFT JOIN ticket_types tt ON tt.id = b.ticket_type_id
    LEFT JOIN checkins c ON c.booking_id = b.id
    WHERE b.show_id = p_show_id
    ORDER BY b.booked_on DESC;
$$;

-- 4. get_ticket_remaining: Remaining tickets for a ticket_type (show seat_limit governs if quantity_limit IS NULL)
CREATE OR REPLACE FUNCTION get_ticket_remaining(p_ticket_type_id UUID)
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
    v_show_id UUID;
    v_qty_limit INT;
    v_sold INT;
    v_show_free INT;
BEGIN
    SELECT show_id, quantity_limit INTO v_show_id, v_qty_limit
    FROM ticket_types
    WHERE id = p_ticket_type_id;

    IF v_show_id IS NULL THEN
        RETURN 0;
    END IF;

    v_show_free := get_free_seats(v_show_id);

    IF v_qty_limit IS NULL THEN
        RETURN v_show_free;
    END IF;

    SELECT COALESCE(SUM(oi.quantity), 0)::INT INTO v_sold
    FROM order_items oi
    INNER JOIN orders o ON o.id = oi.order_id
    WHERE oi.ticket_type_id = p_ticket_type_id
      AND o.pay_state != 'refunded';

    RETURN LEAST(GREATEST(v_qty_limit - v_sold, 0), v_show_free);
END;
$$;

-- 5. validate_promo: Validates promo code against active flag, expiry, usage_limit, and show_id
CREATE OR REPLACE FUNCTION validate_promo(p_code TEXT, p_show_id UUID)
RETURNS TABLE (
    promo_id UUID,
    discount_kind TEXT,
    discount_value NUMERIC,
    is_valid BOOLEAN,
    reason TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_promo promo_codes%ROWTYPE;
BEGIN
    SELECT * INTO v_promo
    FROM promo_codes
    WHERE LOWER(code) = LOWER(TRIM(p_code));

    IF NOT FOUND THEN
        RETURN QUERY SELECT NULL::UUID, NULL::TEXT, 0::NUMERIC, FALSE, 'Promo code not found';
        RETURN;
    END IF;

    IF NOT v_promo.is_active THEN
        RETURN QUERY SELECT v_promo.id, v_promo.discount_kind::TEXT, v_promo.discount_value, FALSE, 'Promo code is inactive';
        RETURN;
    END IF;

    IF v_promo.expires_at IS NOT NULL AND NOW() > v_promo.expires_at THEN
        RETURN QUERY SELECT v_promo.id, v_promo.discount_kind::TEXT, v_promo.discount_value, FALSE, 'Promo code has expired';
        RETURN;
    END IF;

    IF v_promo.usage_limit IS NOT NULL AND v_promo.times_used >= v_promo.usage_limit THEN
        RETURN QUERY SELECT v_promo.id, v_promo.discount_kind::TEXT, v_promo.discount_value, FALSE, 'Promo code usage limit reached';
        RETURN;
    END IF;

    IF v_promo.show_id IS NOT NULL AND v_promo.show_id != p_show_id THEN
        RETURN QUERY SELECT v_promo.id, v_promo.discount_kind::TEXT, v_promo.discount_value, FALSE, 'Promo code is not valid for this show';
        RETURN;
    END IF;

    RETURN QUERY SELECT v_promo.id, v_promo.discount_kind::TEXT, v_promo.discount_value, TRUE, 'Valid promo code';
END;
$$;
